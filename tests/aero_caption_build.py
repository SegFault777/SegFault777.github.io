#!/usr/bin/env python3
"""Build the Aero caption buttons (Windows 7) from the 13 reference screenshots.

Input : tests/refs/aero-caption/*.png (state list and the 1 px alignment: aero_glow_unblend.py)
Output: miniwin/css/assets/aero-caption/body-<state>.png  the three buttons, 110 x 22, opaque, glyphs included
        miniwin/css/assets/aero-caption/glow-<state>.png  the light around the group, 130 x 42 (10 px margin),
                                                          RGBA, transparent inside the group
        miniwin/css/components/41b-aero-caption-pixels.css the CSS that picks the picture for each state
        tests/out/aero-caption/build.json                 counts and errors

Why pictures: a screenshot pixel is one RGBA value, and the browser draws a PNG pixel for pixel at 100 %. The light
of a hovered button also falls on its neighbours (about 190 of their pixels change), so the body picture is the
whole group as each state shows it.

Two screenshots exist per state, each with the cursor somewhere else. A pixel where they disagree has the cursor in
one of them. Outside the group, the candidate closer to the glow line (frame colour to light colour) wins; otherwise
the cursor-coloured candidate loses; otherwise the candidate closer to the median of its 5 x 5 agreeing neighbours.

Light: each glow pixel is a colour and an alpha. The alpha starts from the unblended value and the colour from the
best fit over the frame. Then, with --calibrate N, the build renders the site's CSS in Chromium and nudges each
light pixel's colour or alpha toward the reference, N times. That absorbs the browser's 8-bit compositing rounding,
which is what leaves +-1 to +-3 levels after a plain fit.

Run:  python3 tests/aero_caption_build.py [--calibrate N]
"""
import json
import pathlib
import subprocess
import sys
import time
import urllib.request

import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import aero_glow_unblend as g  # noqa: E402

GX0, GX1, GY0, GY1 = 16, 125, 21, 42     # group box, inclusive: 110 x 22
M = 10                                    # light margin
GLOW_W, GLOW_H = (GX1 - GX0 + 1) + 2 * M, (GY1 - GY0 + 1) + 2 * M   # 130 x 42
SX, SY = GX0 - M, GY0 - M                 # sprite origin on the 151 x 71 reference (6, 11)
ASSETS = ROOT / "miniwin" / "css" / "assets" / "aero-caption"
CSS_OUT = ROOT / "miniwin" / "css" / "components" / "41b-aero-caption-pixels.css"
OUT = HERE / "out" / "aero-caption"
ASSET_URL = "../assets/aero-caption/"
FAMILY = {"min": "blue", "max": "blue", "close": "red"}
# Light colours from the overlay fit in aero_glow_unblend.py (aero_glow.json, overlay_light_rgb).
LIGHT = {"blue": np.array([93.0, 196.0, 240.0]), "red": np.array([230.0, 142.0, 117.0])}
BUTTONS = ("min", "max", "close")


def is_cursor_colour(p):
    """Near-white (the cursor fill and its anti-aliased edge) or near-black (its outline)."""
    return (p.min(axis=-1) >= 240) | (p.max(axis=-1) <= 15)


def line_distance(obs, back, light):
    """Distance from obs to the segment between back and light. Any pixel the glow can make lies on it."""
    v = light - back
    den = np.maximum((v * v).sum(axis=-1), 1e-9)
    t = np.clip(((obs - back) * v).sum(axis=-1) / den, 0.0, 1.0)
    return np.linalg.norm(obs - (back + t[..., None] * v), axis=-1)


def resolve(o1, o2, back, light, group):
    """One cursor-free frame from two screenshots. Returns (frame, counts)."""
    agree = np.abs(o1 - o2).max(axis=2) <= 2
    frame = o1.copy()
    counts = {"agree": int(agree.sum()), "rule_line": 0, "rule_cursor": 0, "rule_neighbour": 0, "no_neighbour": 0}
    H, W, _ = o1.shape
    d1 = line_distance(o1, back, light)
    d2 = line_distance(o2, back, light)
    for y, x in zip(*np.where(~agree)):
        if not group[y, x] and abs(d1[y, x] - d2[y, x]) > 3:
            frame[y, x] = o1[y, x] if d1[y, x] < d2[y, x] else o2[y, x]
            counts["rule_line"] += 1
            continue
        c1, c2 = is_cursor_colour(o1[y, x]), is_cursor_colour(o2[y, x])
        if c1 != c2:
            frame[y, x] = o2[y, x] if c1 else o1[y, x]
            counts["rule_cursor"] += 1
            continue
        y0, y1, x0, x1 = max(0, y - 2), min(H, y + 3), max(0, x - 2), min(W, x + 3)
        nb = o1[y0:y1, x0:x1][agree[y0:y1, x0:x1]]
        if len(nb) == 0:
            frame[y, x] = o1[y, x]
            counts["no_neighbour"] += 1
            continue
        med = np.median(nb, axis=0)
        e1 = np.abs(o1[y, x] - med).sum()
        e2 = np.abs(o2[y, x] - med).sum()
        frame[y, x] = o1[y, x] if e1 <= e2 else o2[y, x]
        counts["rule_neighbour"] += 1
    return frame, counts


def fit_light(obs, back):
    """Per pixel, an 8-bit (colour, alpha) that reproduces obs over back with the smallest error."""
    diff = obs - back
    m = np.where(diff > 0, 255.0 - back, back)
    ratio = np.where(m > 0, np.abs(diff) / np.maximum(m, 1e-9), 0.0)
    a0 = np.clip(np.rint(ratio.max(axis=2) * 255), 0, 255).astype(int)
    best_err = np.full(obs.shape[:2], 1e9)
    best_a = np.zeros(obs.shape[:2], dtype=int)
    best_c = np.zeros(obs.shape, dtype=float)
    for da in range(-2, 3):
        a8 = np.clip(a0 + da, 1, 255)
        af = a8[..., None] / 255.0
        c = np.clip(np.rint(back + diff / af), 0, 255)
        recon = np.rint(back * (1 - af) + c * af)
        err = np.abs(recon - obs).max(axis=2)
        better = err < best_err
        best_err = np.where(better, err, best_err)
        best_a = np.where(better, a8, best_a)
        best_c = np.where(better[..., None], c, best_c)
    still = (diff == 0).all(axis=2)
    return best_c, np.where(still, 0, best_a), best_err


def load_states(back):
    """Every state: its cursor-free frame, the body picture, and the light (colour C, alpha A, float/int)."""
    yy, xx = np.mgrid[0:back.shape[0], 0:back.shape[1]]
    group = (xx >= GX0) & (xx <= GX1) & (yy >= GY0) & (yy <= GY1)
    inside_sprite = np.zeros((GLOW_H, GLOW_W), dtype=bool)
    inside_sprite[M:M + GY1 - GY0 + 1, M:M + GX1 - GX0 + 1] = True
    states = {"normal": {"pair": None}}
    states.update({name: {"pair": pair} for name, pair in g.STATES.items()})
    for name, s in states.items():
        if s["pair"] is None:
            frame, counts = back.copy(), {"agree": int(back.size // 3), "rule_line": 0, "rule_cursor": 0,
                                          "rule_neighbour": 0, "no_neighbour": 0}
        else:
            light = LIGHT[FAMILY[name.split("_")[0]]]
            frame, counts = resolve(g.load(s["pair"][0]), g.load(s["pair"][1]), back, light, group)
        s["counts"] = counts
        s["body"] = frame[GY0:GY1 + 1, GX0:GX1 + 1].astype(np.uint8)
        s["target"] = frame[SY:SY + GLOW_H, SX:SX + GLOW_W].astype(float)
        s["back"] = back[SY:SY + GLOW_H, SX:SX + GLOW_W].astype(float)
        s["outside"] = ~inside_sprite
        C, A, err = fit_light(s["target"], s["back"])
        A = np.where(inside_sprite, 0, A)
        s["C"], s["A"] = C, A.astype(int)
        s["fit_err"] = int(err[s["outside"]].max()) if s["outside"].any() else 0
    return states


def write_assets(states):
    ASSETS.mkdir(parents=True, exist_ok=True)
    sizes = {}
    for name, s in states.items():
        slug = name.replace("_", "-")
        body = np.zeros((GY1 - GY0 + 1, GX1 - GX0 + 1, 4), dtype=np.uint8)
        body[..., :3] = s["body"]
        body[..., 3] = 255
        path = ASSETS / f"body-{slug}.png"
        Image.fromarray(body, "RGBA").save(path, optimize=True)
        sizes[path.name] = path.stat().st_size
        if name == "normal":
            continue
        glow = np.zeros((GLOW_H, GLOW_W, 4), dtype=np.uint8)
        glow[..., :3] = np.clip(np.rint(s["C"]), 0, 255).astype(np.uint8)
        glow[..., 3] = np.clip(s["A"], 0, 255).astype(np.uint8)
        path = ASSETS / f"glow-{slug}.png"
        Image.fromarray(glow, "RGBA").save(path, optimize=True)
        sizes[path.name] = path.stat().st_size
    return sizes


def write_css():
    # the three buttons' left edges inside the 110 px group picture
    OFF = {"min": 0, "max": 30, "close": 60}
    lines = [
        "/* Aero caption buttons (Windows 7), pixel-exact at 100 %.",
        "   Generated by tests/aero_caption_build.py from the 13 reference screenshots in tests/refs/aero-caption.",
        "   The group (min, max, close) is one picture per state: body-<state>.png, 110 x 22, opaque, glyphs included.",
        "   The light around it is glow-<state>.png, 130 x 42 with a 10 px margin, transparent inside the group.",
        "   Each button carries two layers: ::before is the group picture of its own hover, ::after is its light.",
        "   Hover fades them in (130 ms, ease-in-out) and out (270 ms, linear), as in the Windows 7 recordings.",
        "   :active (pressed) switches to the pressed pictures at once and comes after :hover, so it wins.",
        "   The panels clip with a 10 px margin so the light can leave the window. Do not edit by hand: re-run the script. */",
        "body.aero-mode .wc{width:110px;height:22px;background:url(" + ASSET_URL + "body-normal.png) no-repeat}",
        "body.aero-mode .wc-min{width:30px;height:22px}",
        "body.aero-mode .wc-max{width:30px;height:22px}",
        "body.aero-mode .wc-close{width:50px;height:22px}",
        "body.aero-mode .wc-b{position:relative;box-sizing:border-box;height:22px;border:0;border-radius:0;background:none;box-shadow:none;transition:none}",
        "body.aero-mode .wc-b:hover,body.aero-mode .wc-b:active{background:none;border:0;box-shadow:none}",
        "body.aero-mode .panel{overflow:clip;overflow-clip-margin:10px}",
    ]
    for b in BUTTONS:
        o = OFF[b]
        lines.append(
            f'body.aero-mode .wc-{b}::before{{content:"";display:block;position:absolute;left:-{o}px;top:0;'
            f'width:110px;height:22px;background:url({ASSET_URL}body-{b}-hover.png) no-repeat;'
            f'opacity:0;pointer-events:none;transition:opacity 270ms linear}}')
        lines.append(
            f'body.aero-mode .wc-{b}::after{{content:"";display:block;position:absolute;left:-{o + M}px;top:-{M}px;'
            f'width:{GLOW_W}px;height:{GLOW_H}px;background:url({ASSET_URL}glow-{b}-hover.png) no-repeat;'
            f'opacity:0;pointer-events:none;transition:opacity 270ms linear}}')
    lines.append("body.aero-mode .wc-b:hover::before,body.aero-mode .wc-b:hover::after{opacity:1;transition:opacity 130ms ease-in-out}")
    for b in BUTTONS:
        lines.append(f"body.aero-mode .wc-{b}:active::before{{background-image:url({ASSET_URL}body-{b}-pressed.png);opacity:1;transition:none}}")
        lines.append(f"body.aero-mode .wc-{b}:active::after{{background-image:url({ASSET_URL}glow-{b}-pressed.png);opacity:1;transition:none}}")
    CSS_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")


CAND_JS = """async ([sel, u]) => {
  await new Promise((res, rej) => { const i = new Image(); i.onload = res; i.onerror = rej; i.src = u; });
  document.getElementById('cand').textContent = sel + '{background-image:url(' + u + ') !important}';
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
}"""


def set_pointer(page, name):
    """Hover or press the button of a state (or nothing for normal), the same way the check does."""
    page.mouse.up()
    page.mouse.move(140, 5)
    page.wait_for_timeout(60)
    if name == "normal":
        return
    btn, mode = name.split("_")
    box = page.locator(f"#p .wc-{btn}").bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    if mode == "pressed":
        page.mouse.down()
    page.wait_for_timeout(60)


def calibrate(states, rounds, port=8781):
    """For each glow pixel and channel, pick the colour and alpha that Chromium draws exactly as the reference.

    One round: every glow state is drawn 15 times in Chromium, with the alpha moved by -1, 0 or +1 and the colour
    of all three channels moved by -2 .. +2 (the glow sprite is swapped in through a style rule, so the page and
    its hover rules are the real ones). A pixel's channel depends only on its own colour and alpha, so each
    channel takes its best colour offset, and the alpha offset is the one with the smallest total error."""
    from io import BytesIO
    from playwright.sync_api import sync_playwright
    from aero_caption_check import PAGE

    cand_dir = OUT / "cand"
    cand_dir.mkdir(parents=True, exist_ok=True)
    (OUT / "page.html").write_text(PAGE, encoding="utf-8")
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
                           cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    history = []
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=0.5)
                break
            except Exception:
                time.sleep(0.05)
        url = f"http://127.0.0.1:{port}/tests/out/aero-caption/page.html"
        glow_names = [n for n in states if n != "normal"]
        for _ in range(rounds):
            changed = 0
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 151, "height": 71}, device_scale_factor=1)
                page.goto(url)
                page.wait_for_load_state("load")
                page.evaluate("document.fonts.ready")
                page.evaluate("() => { const t = document.createElement('style'); t.id = 'cand'; document.head.appendChild(t); }")
                for name in glow_names:
                    st = states[name]
                    slug = name.replace("_", "-")
                    outside = st["outside"]
                    base_c = np.clip(np.rint(st["C"]), 0, 255)
                    base_a = st["A"].astype(int)
                    errs = {}
                    for ja in (-1, 0, 1):
                        for k in (-2, -1, 0, 1, 2):
                            glow = np.zeros((GLOW_H, GLOW_W, 4), dtype=np.uint8)
                            glow[..., :3] = np.clip(base_c + k, 0, 255).astype(np.uint8)
                            glow[..., 3] = np.clip(base_a + ja, 0, 255).astype(np.uint8)
                            glow[~outside, 3] = 0
                            fn = cand_dir / f"{slug}-{ja + 1}-{k + 2}.png"
                            Image.fromarray(glow, "RGBA").save(fn, optimize=True)
                            set_pointer(page, name)
                            page.evaluate(CAND_JS, [f"#p .wc-{name.split('_')[0]}::after", f"/tests/out/aero-caption/cand/{fn.name}"])
                            png = page.screenshot(clip={"x": 0, "y": 0, "width": 151, "height": 71})
                            img = np.array(Image.open(BytesIO(png)).convert("RGB")).astype(int)
                            region = img[SY:SY + GLOW_H, SX:SX + GLOW_W]
                            errs[(ja, k)] = np.abs(region - st["target"])
                    total_by_ja = []
                    k_by_ja = []
                    for ja in (-1, 0, 1):
                        e_best = np.full((GLOW_H, GLOW_W, 3), 1e9)
                        k_best = np.zeros((GLOW_H, GLOW_W, 3), dtype=int)
                        for k in (-2, -1, 0, 1, 2):
                            e = errs[(ja, k)]
                            better = e < e_best
                            e_best = np.where(better, e, e_best)
                            k_best = np.where(better, k, k_best)
                        total_by_ja.append(e_best.sum(axis=2))
                        k_by_ja.append(k_best)
                    totals = np.stack(total_by_ja)              # 3 x H x W
                    pick = np.argmin(totals, axis=0)            # which alpha offset per pixel
                    ja_val = pick - 1
                    ks = np.stack(k_by_ja)                      # 3 x H x W x 3
                    k_val = np.take_along_axis(ks, pick[None, ..., None].repeat(3, axis=3), axis=0)[0]
                    new_a = np.where(outside, np.clip(base_a + ja_val, 0, 255), 0)
                    new_c = np.where(outside[..., None], np.clip(base_c + k_val, 0, 255), st["C"])
                    changed += int(((new_a != base_a) | (np.abs(new_c - base_c) > 0).any(axis=2)).sum())
                    st["A"] = new_a
                    st["C"] = new_c.astype(float)
                    exact = int((totals.min(axis=0)[outside] == 0).sum())
                    print(f"  {name:13s} glow pixels exact in this round's best candidate: {exact} / {int(outside.sum())}")
                browser.close()
            write_assets(states)
            history.append(changed)
            if changed == 0:
                break
    finally:
        srv.terminate()
        for f in cand_dir.glob("*.png"):
            f.unlink()
    return history


def main(argv):
    rounds = int(argv[argv.index("--calibrate") + 1]) if "--calibrate" in argv else 0
    OUT.mkdir(parents=True, exist_ok=True)
    back = g.load(g.BACKDROP)
    states = load_states(back)
    sizes = write_assets(states)
    write_css()
    history = calibrate(states, rounds) if rounds else []
    summary = {
        "states": {n: {"counts": s["counts"], "fit_max_error": s["fit_err"]} for n, s in states.items()},
        "calibration_changed_pixels_per_round": history,
        "file_bytes": sizes,
    }
    (OUT / "build.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    for n, s in states.items():
        c = s["counts"]
        print(f"{n:14s} cursor-line={c['rule_line']:3d} cursor-colour={c['rule_cursor']:3d} "
              f"neighbour={c['rule_neighbour']:3d} fit max err={s['fit_err']}")
    if history:
        print("calibration changed pixels per round:", history)
    print("sprite files:", len(sizes), "total bytes:", sum(sizes.values()))


if __name__ == "__main__":
    main(sys.argv[1:])
