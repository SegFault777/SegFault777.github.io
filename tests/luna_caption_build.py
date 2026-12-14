#!/usr/bin/env python3
"""Build the Luna caption buttons (Windows XP) from the 13 reference screenshots.

Input : tests/refs/luna-caption/WINXP_LUNA_WCB*.png (the normal state and six states with two shots each: L and R,
        the cursor on the left or the right of the button)
Output: miniwin/css/assets/luna-caption/body-<state>.png  the three buttons as one 67 x 21 picture per state,
                                                          opaque, glyphs included
        miniwin/css/components/41c-luna-caption-pixels.css the CSS that picks the picture for each state
        tests/out/luna-caption/build.json                 counts and decisions

Why pictures: a screenshot pixel is one RGBA value, and the browser draws a PNG pixel for pixel at 100 %. The XP
screenshots show no light outside the buttons (the Aero build needed a glow layer; this one does not), so the group
picture is the whole truth for each state.

Cursor: each state has two shots with the cursor in a different place. A pixel where the two agree is the screen's
pixel. Where they differ, one of them has the cursor. Pure black is never a pixel of these buttons (the cursor outline
is), so the other shot wins. Two more cases:
  * a pixel outside the pressed or hovered button: in the screenshots every state of the same kind (all hovers, or
    all presses) shows one value there, so that value decides;
  * a pixel inside it: nothing else shows it, so it is predicted from the pixel's colour in the normal frame and its
    place in the button (the 4 agreeing pixels of the state nearest in colour and position, median). On the agreeing
    pixels the prediction is within about 1 level at the median and 6 to 14 at the 90th percentile; the shot closer
    to it wins.
A few decisions stay uncertain: where neither shot is near the prediction. build.json counts them (margin_under_12 is
a rough count of close calls). Those pixels are the ones to re-check with a fresh capture if the buttons ever look
off at the bottom corners.

Run:  python3 tests/luna_caption_build.py
"""
import json
import pathlib
import sys

import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
REF = HERE / "refs" / "luna-caption"
ASSETS = ROOT / "miniwin" / "css" / "assets" / "luna-caption"
CSS_OUT = ROOT / "miniwin" / "css" / "components" / "41c-luna-caption-pixels.css"
OUT = HERE / "out" / "luna-caption"
ASSET_URL = "../assets/luna-caption/"

# The group box on the 117 x 61 reference (inclusive): three 21 x 21 buttons, 2 px apart.
GX0, GY0 = 19, 16
GW, GH = 67, 21
BW = 21
OFF = {"min": 0, "max": 23, "close": 46}          # left edge of each button inside the group
BUTTONS = ("min", "max", "close")

NORMAL = "WINXP_LUNA_WCB.png"
STATES = {
    "min_hover": ("WINXP_LUNA_WCB_MINI_HV_L.png", "WINXP_LUNA_WCB_MINI_HV_R.png"),
    "min_pressed": ("WINXP_LUNA_WCB_MINI_PR_L.png", "WINXP_LUNA_WCB_MINI_PR_R.png"),
    "max_hover": ("WINXP_LUNA_WCB_MAX_HV_L.png", "WINXP_LUNA_WCB_MAX_HV_R.png"),
    "max_pressed": ("WINXP_LUNA_WCB_MAX_PR_L.png", "WINXP_LUNA_WCB_MAX_PR_R.png"),
    "close_hover": ("WINXP_LUNA_WCB_CL_HV_L.png", "WINXP_LUNA_WCB_CL_HV_R.png"),
    "close_pressed": ("WINXP_LUNA_WCB_CL_PR_L.png", "WINXP_LUNA_WCB_CL_PR_R.png"),
}


def group(name):
    """The 67 x 21 group of a reference screenshot, as int RGB."""
    img = np.array(Image.open(REF / name).convert("RGB")).astype(int)
    assert img.shape[:2] == (61, 117), (name, img.shape)
    return img[GY0:GY0 + GH, GX0:GX0 + GW]


def is_black(p):
    """The cursor outline. These buttons have no pixel this dark, so a near-black pixel is the cursor."""
    return p.max(axis=-1) <= 8


def predict_target(normal, agree, frame, y, x, k=4):
    """Predicted colour of a pixel inside the hovered or pressed button: the median of the k agreeing pixels of this
    state nearest in (normal colour, x, y). The normal colour is exact for every pixel, so it is the feature."""
    ys, xs = np.where(agree)
    if len(ys) == 0:
        return None
    feat = np.c_[normal[ys, xs], xs * 4.0, ys * 4.0]
    query = np.r_[normal[y, x], x * 4.0, y * 4.0]
    d = np.abs(feat - query).sum(axis=1)
    idx = np.argsort(d)[:k]
    return np.median(frame[ys[idx], xs[idx]], axis=0)


def kind_values(states):
    """For each kind ('hover' or 'pressed'): the agreed value of every pixel outside the button of each state.

    A pixel outside a state's own button is the same in every state of that kind where both shots agree; a
    disagreement there is the cursor. Returns {kind: {(x, y): value}} and the number of pixels that had two values.
    """
    values = {}
    conflicts = {}
    for kind in ("hover", "pressed"):
        seen = {}
        for name, (first, second) in states.items():
            if name.split("_", 1)[1] != kind:
                continue
            target = name.split("_")[0]
            agree = np.abs(first - second).max(axis=2) == 0
            for y, x in zip(*np.where(agree)):
                if button_at(x) == target:
                    continue
                seen.setdefault((int(x), int(y)), set()).add(tuple(int(v) for v in first[y, x]))
        values[kind] = {p: next(iter(v)) for p, v in seen.items() if len(v) == 1}
        conflicts[kind] = sum(len(v) > 1 for v in seen.values())
    return values, conflicts


def button_at(x):
    """The button whose box holds group column x, or None (the gap)."""
    for k, o in OFF.items():
        if o <= x < o + BW:
            return k
    return None


def resolve(state, normal, first, second, outside):
    """One cursor-free 67 x 21 picture for a state, and the counts of how each pixel was decided."""
    btn = state.split("_")[0]
    kind = state.split("_")[1]
    agree = np.abs(first - second).max(axis=2) == 0
    frame = first.copy()
    counts = {"agree": int(agree.sum()), "cursor_black": 0, "outside_kind": 0, "outside_kind_contradicted": 0,
              "outside_normal": 0, "target_predicted": 0, "target_no_neighbour": 0}
    margins = []
    for y, x in zip(*np.where(~agree)):
        a, b = first[y, x], second[y, x]
        ba, bb = is_black(a), is_black(b)
        if ba != bb:
            frame[y, x] = b if ba else a
            counts["cursor_black"] += 1
            continue
        if button_at(x) != btn:
            known = outside[kind].get((int(x), int(y)))
            if known is not None:
                known = np.array(known)
                if np.array_equal(known, a) or np.array_equal(known, b):
                    frame[y, x] = known
                    counts["outside_kind"] += 1
                    continue
                # The kind value matches neither shot here: the screenshots do not say which shot is right at this
                # corner. Take the shot closer to the value the other states show.
                counts["outside_kind_contradicted"] += 1
                frame[y, x] = a if np.abs(a - known).sum() <= np.abs(b - known).sum() else b
                continue
            ref = normal[y, x]
            counts["outside_normal"] += 1
        else:
            ref = predict_target(normal, agree, frame, y, x)
            if ref is None:
                ref = normal[y, x]
                counts["target_no_neighbour"] += 1
            else:
                counts["target_predicted"] += 1
        da = np.abs(a - ref).sum()
        db = np.abs(b - ref).sum()
        frame[y, x] = a if da <= db else b
        margins.append(int(abs(da - db)))
    counts["margin_under_12"] = int(sum(m < 12 for m in margins))
    return frame, counts


def write_assets(pictures):
    ASSETS.mkdir(parents=True, exist_ok=True)
    sizes = {}
    for name, pic in pictures.items():
        rgba = np.zeros((GH, GW, 4), dtype=np.uint8)
        rgba[..., :3] = pic.astype(np.uint8)
        rgba[..., 3] = 255
        path = ASSETS / f"body-{name.replace('_', '-')}.png"
        Image.fromarray(rgba, "RGBA").save(path, optimize=True)
        sizes[path.name] = path.stat().st_size
    return sizes


def write_css():
    lines = [
        "/* Luna caption buttons (Windows XP), pixel-exact at 100 %.",
        "   Generated by tests/luna_caption_build.py from the 13 reference screenshots in tests/refs/luna-caption.",
        "   The three buttons are one 67 x 21 picture per state (body-<state>.png), opaque: the glass, borders and",
        "   glyphs of each button, and the title-bar blue between them. The XP buttons have no light outside their",
        "   box, so there is no glow layer and no transition: the pictures switch at once, as the screenshots do.",
        "   Each button carries a ::before with the group picture of its own hover; a press switches it to the",
        "   pressed picture (:active comes after :hover, so it wins). The glyphs are in the pictures, so the SVG",
        "   glyphs are hidden. Do not edit by hand: re-run the script. */",
        f"body.luna-mode .wc{{width:{GW}px;height:{GH}px;background:url({ASSET_URL}body-normal.png) no-repeat}}",
        f"body.luna-mode .wc-b{{position:relative;box-sizing:border-box;width:{BW}px;height:{GH}px;border:0;"
        "border-radius:0;background:none;box-shadow:none;transition:none}",
        "body.luna-mode .wc-b:hover,body.luna-mode .wc-b:active{background:none;border:0;box-shadow:none}",
        "body.luna-mode .wc-b svg{display:none}",
    ]
    for b in BUTTONS:
        lines.append(
            f'body.luna-mode .wc-{b}::before{{content:"";display:block;position:absolute;left:{-OFF[b]}px;top:0;'
            f'width:{GW}px;height:{GH}px;background:url({ASSET_URL}body-{b}-hover.png) no-repeat;'
            f'opacity:0;pointer-events:none}}')
    lines.append("body.luna-mode .wc-b:hover::before{opacity:1}")
    for b in BUTTONS:
        lines.append(f"body.luna-mode .wc-{b}:active::before{{background-image:url({ASSET_URL}body-{b}-pressed.png);"
                     "opacity:1}")
    CSS_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main(argv):
    OUT.mkdir(parents=True, exist_ok=True)
    normal = group(NORMAL)
    assert not is_black(normal).any(), "the normal frame must have no cursor"
    pictures = {"normal": normal}
    summary = {"states": {}}
    loaded = {name: (group(f), group(s)) for name, (f, s) in STATES.items()}
    outside, conflicts = kind_values(loaded)
    summary["kind_conflicts"] = conflicts
    for name, (first, second) in loaded.items():
        pic, counts = resolve(name, normal, first, second, outside)
        pictures[name] = pic
        summary["states"][name] = counts
    sizes = write_assets(pictures)
    write_css()
    summary["file_bytes"] = sizes
    (OUT / "build.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("pixels with two values inside one kind:", conflicts)
    for name, counts in summary["states"].items():
        print(f"{name:14s} agree={counts['agree']:4d} cursor-black={counts['cursor_black']:3d} "
              f"kind={counts['outside_kind']:3d} (contradicted={counts['outside_kind_contradicted']}) "
              f"normal={counts['outside_normal']:3d} target={counts['target_predicted']:3d} "
              f"margin<12={counts['margin_under_12']:3d}")
    print("sprite files:", len(sizes), "total bytes:", sum(sizes.values()))


if __name__ == "__main__":
    main(sys.argv[1:])
