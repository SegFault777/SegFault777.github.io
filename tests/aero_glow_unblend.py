#!/usr/bin/env python3
"""Back-calculate the light behind the Aero caption buttons (hover and pressed glow).

The reference screenshots in tests/refs/aero-caption show the glow as light laid over the
window frame. The frame without any light is normal.png. Two inverse models are fitted per state:

  overlay   O = (1 - a) * B + a * L    one light colour L, per-pixel intensity a
  additive  O = B + k * u              one light direction u (unit RGB), per-pixel strength k

O is the observed pixel and B the normal frame. Pixels inside the button boxes are skipped:
the button glass changes colour on hover and is not part of the light.

Every state has two screenshots with the cursor in a different place. A pixel is used only
when both screenshots agree within 2 levels, so the cursor never leaks into the result.

Run:  python3 tests/aero_glow_unblend.py
Output: tests/out/aero-glow/ (alpha and light maps, aero_glow.json)
"""
import json
import pathlib

import numpy as np
from PIL import Image
from scipy.optimize import minimize

HERE = pathlib.Path(__file__).resolve().parent
REF = HERE / "refs" / "aero-caption"
OUT = HERE / "out" / "aero-glow"

# Outer box of the three buttons on the 151 x 71 reference crop (inclusive pixel coordinates)
BOX_X0, BOX_X1 = 16, 125
BOX_Y0, BOX_Y1 = 21, 42

BACKDROP = "normal.png"
STATES = {
    "min_hover": ("min_hover_1.png", "min_hover_2.png"),
    "min_pressed": ("min_pressed_1.png", "min_pressed_2.png"),
    "max_hover": ("max_hover_1.png", "max_hover_2.png"),
    "max_pressed": ("max_pressed_1.png", "max_pressed_2.png"),
    "close_hover": ("close_hover_1.png", "close_hover_2.png"),
    "close_pressed": ("close_pressed_1.png", "close_pressed_2.png"),
}


# Three hover captures (the chrome_ files) sit one pixel to the right of the frame in the
# other screenshots: their window edges are at x + 1. Shifting them back makes every
# reference share the frame's coordinates (found by searching integer shifts against normal.png).
ALIGN_X = {"min_hover_2.png": -1, "max_hover_2.png": -1, "close_hover_2.png": -1}


def load(name):
    img = np.array(Image.open(REF / name).convert("RGB")).astype(float)
    shift = ALIGN_X.get(name, 0)
    if shift:
        img = np.roll(img, shift, axis=1)   # out[:, x] = in[:, x - shift]
    return img


def luma(rgb):
    return 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]


def unblend(obs, back):
    """Per pixel, the smallest alpha that lets a colour in [0, 255] produce obs over back."""
    diff = obs - back
    scale = np.where(diff > 0, 255.0 - back, back)
    ratio = np.where(scale > 0, np.abs(diff) / np.maximum(scale, 1e-9), 0.0)
    alpha = np.clip(ratio.max(axis=2), 0.0, 1.0)
    light = back + diff / np.maximum(alpha, 1e-9)[..., None]
    return alpha, light


def overlay_loss(light_rgb, diff, back_px):
    v = light_rgb[None, :] - back_px
    den = (v * v).sum(axis=1) + 1e-9
    a = np.clip((diff * v).sum(axis=1) / den, 0.0, 1.0)
    r = diff - a[:, None] * v
    return float((r * r).sum())


def overlay_alpha(light_rgb, diff, back_px):
    v = light_rgb[None, :] - back_px
    den = (v * v).sum(axis=1) + 1e-9
    return np.clip((diff * v).sum(axis=1) / den, 0.0, 1.0)


def additive_fit(diff):
    _, _, vt = np.linalg.svd(diff, full_matrices=False)
    u = vt[0]
    if u.sum() < 0:
        u = -u
    k = diff @ u
    r = diff - k[:, None] * u[None, :]
    return u, k, float(np.sqrt((r * r).mean()))


def side_means(alpha, mask, yy, xx):
    in_x = (xx >= BOX_X0) & (xx <= BOX_X1)
    in_y = (yy >= BOX_Y0) & (yy <= BOX_Y1)
    sides = {
        "top": (yy < BOX_Y0) & in_x,
        "bottom": (yy > BOX_Y1) & in_x,
        "left": (xx < BOX_X0) & in_y,
        "right": (xx > BOX_X1) & in_y,
    }
    return {k: round(float(alpha[m & mask].mean()), 4) for k, m in sides.items()}


def distance_profile(alpha, mask, dist, max_d=12):
    d_int = np.rint(dist).astype(int)
    out = []
    for d in range(1, max_d + 1):
        m = mask & (d_int == d)
        out.append(round(float(alpha[m].mean()), 4) if m.any() else None)
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    back = load(BACKDROP)
    H, W, _ = back.shape
    yy, xx = np.mgrid[0:H, 0:W]
    inside = (xx >= BOX_X0) & (xx <= BOX_X1) & (yy >= BOX_Y0) & (yy <= BOX_Y1)
    # the last column is not valid for the shifted captures (it wraps around)
    outside = (~inside) & (xx < W - 1)
    dx = np.maximum(np.maximum(BOX_X0 - xx, 0), np.maximum(xx - BOX_X1, 0))
    dy = np.maximum(np.maximum(BOX_Y0 - yy, 0), np.maximum(yy - BOX_Y1, 0))
    dist = np.hypot(dx, dy)
    y_back = luma(back)

    results = {}
    print(f"{'state':13s} {'px':>5s} {'cursor':>6s} {'peak a':>6s} {'peak dY':>7s} "
          f"{'overlay L (r,g,b)':>19s} {'ov rms':>6s} {'add rms':>7s} {'far max':>7s}")
    for state, (f1, f2) in STATES.items():
        o1, o2 = load(f1), load(f2)
        spread = np.abs(o1 - o2).max(axis=2)
        near = outside & (spread <= 2)          # both screenshots agree: no cursor
        cursor = outside & (spread > 2)         # one screenshot has the cursor here

        alpha, light = unblend(o1, back)
        glow = near & (alpha > 0.02)
        far = near & (dist > 14)
        far_max = float(np.abs(o1 - back)[far].max()) if far.any() else 0.0

        d = (o1 - back)[glow]                   # observed change, glow pixels only
        bp = back[glow]
        a_w = alpha[glow]
        l_px = light[glow]

        # overlay model: one light colour, per-pixel intensity
        l0 = np.clip((l_px * a_w[:, None]).sum(axis=0) / a_w.sum(), 0, 255)
        fit = minimize(overlay_loss, l0, args=(d, bp), method="L-BFGS-B",
                       bounds=[(0, 255)] * 3)
        light_ov = fit.x
        ov_rms = float(np.sqrt(fit.fun / d.size))
        a_fit = overlay_alpha(light_ov, d, bp)

        # additive model: one light direction, per-pixel strength
        u, k, add_rms = additive_fit(d)

        # per-pixel unblend: reconstruction check
        recon = bp * (1 - a_w)[:, None] + l_px * a_w[:, None]
        recon_err = float(np.abs(recon - o1[glow]).max())
        in_gamut = float(((l_px >= -1) & (l_px <= 256)).all(axis=1).mean())

        peak_dy = float((luma(o1) - y_back)[near].max())
        weighted_light = (l_px * a_w[:, None]).sum(axis=0) / a_w.sum()

        alpha_grid = np.where(near, alpha, 0.0)
        light_grid = np.where(glow[..., None], np.clip(light, 0, 255), 0.0)
        Image.fromarray((np.clip(alpha_grid, 0, 1) * 255).astype(np.uint8)).resize(
            (W * 6, H * 6), Image.NEAREST).save(OUT / f"{state}_alpha.png")
        Image.fromarray(light_grid.astype(np.uint8)).resize(
            (W * 6, H * 6), Image.NEAREST).save(OUT / f"{state}_light.png")

        results[state] = {
            "pixels_used": int(glow.sum()),
            "cursor_pixels_excluded": int(cursor.sum()),
            "peak_alpha_unblend": round(float(alpha[glow].max()), 4),
            "peak_alpha_overlay": round(float(a_fit.max()), 4),
            "peak_luma_increase": round(peak_dy, 2),
            "overlay_light_rgb": [round(float(v), 1) for v in light_ov],
            "overlay_rms": round(ov_rms, 3),
            "weighted_light_rgb": [round(float(v), 1) for v in weighted_light],
            "additive_direction_rgb": [round(float(v), 4) for v in u],
            "additive_peak_k": round(float(np.abs(k).max()), 2),
            "additive_rms": round(add_rms, 3),
            "unblend_recon_max_err": round(recon_err, 3),
            "unblend_in_gamut": round(in_gamut, 4),
            "far_field_max_diff": round(far_max, 3),
            "side_mean_alpha": side_means(alpha, near, yy, xx),
            "distance_mean_alpha_1_to_12": distance_profile(alpha, near, dist),
        }
        r = results[state]
        print(f"{state:13s} {r['pixels_used']:5d} {r['cursor_pixels_excluded']:6d} "
              f"{r['peak_alpha_overlay']:6.3f} {r['peak_luma_increase']:7.1f} "
              f"({light_ov[0]:4.0f},{light_ov[1]:4.0f},{light_ov[2]:4.0f})  {ov_rms:6.2f} "
              f"{add_rms:7.2f} {far_max:7.2f}")

    (OUT / "aero_glow.json").write_text(json.dumps(results, indent=2, ensure_ascii=False))
    print(f"\nwrote {OUT / 'aero_glow.json'}")


if __name__ == "__main__":
    main()
