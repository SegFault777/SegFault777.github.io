#!/usr/bin/env python3
"""Check the Aero caption buttons against the 13 reference screenshots, pixel for pixel, in Chromium.

The page loads the site's own bundle (miniwin/css/bundles/aero.css), puts the window's markup (the same spans as
index.html) on the normal frame (tests/refs/aero-caption/normal.png) at the screenshot's position, then hovers or
presses each button and takes a 151 x 71 screenshot. The window is a .panel, so the check also covers the light
leaving the window (overflow-clip-margin), as it does over the wallpaper in the screenshots.

For each state the render is compared with its two screenshots. Where the two agree, the render must match them
exactly. Where they disagree (the cursor is in one of them), the render must equal one of the two.

Run:   python3 tests/aero_caption_check.py [port]
Needs: pip install playwright && python3 -m playwright install chromium
Output: tests/out/aero-caption/ (page.html, render-<state>.png, report.json). Exit 1 on any mismatch.
"""
import json
import pathlib
import subprocess
import sys
import time
import urllib.request
from io import BytesIO

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import aero_glow_unblend as g  # noqa: E402

OUT = HERE / "out" / "aero-caption"

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Aero caption check</title>
<link rel="stylesheet" href="/miniwin/css/bundles/aero.css">
<style>
html,body{margin:0;padding:0;width:151px;height:71px;overflow:hidden}
body{position:relative}
#bg{position:absolute;left:0;top:0;width:151px;height:71px;display:block}
#p.panel{position:absolute;left:0;top:21px;width:151px;height:50px;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
#p .panel-head{position:relative;height:0;padding:0;margin:0;border:0;background:none}
#p .wc{left:16px;right:auto;top:0}
/* the reference is still: aero lifts a panel 3 px on hover (62-look-motion.css) and plays an entrance motion;
   the check pins both so the buttons stay where the screenshots have them */
*,*::before,*::after{animation:none !important;transition:none !important}
#p.panel,#p.panel:hover{translate:none !important;transform:none !important}
</style></head>
<body class="aero-mode">
<img id="bg" src="/tests/refs/aero-caption/normal.png" alt="">
<div id="p" class="panel"><div class="panel-head" aria-hidden="true"><span class="wc" aria-hidden="true"><span class="wc-b wc-min"><svg class="g-std" viewBox="0 0 10 10"><path d="M2 6.5h6"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.5 3.8L5 6.3l2.5-2.5"/></svg></span><span class="wc-b wc-max"><svg class="g-std" viewBox="0 0 10 10"><rect x="2.5" y="2.5" width="5" height="5"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.5 6.2L5 3.7l2.5 2.5"/></svg></span><span class="wc-b wc-close"><svg class="g-std" viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.8 2.8l4.4 4.4M7.2 2.8L2.8 7.2"/></svg></span></span></div></div>
</body></html>
"""

STATE_NAMES = ["normal"] + list(g.STATES)


def render_all(port=8765):
    """Render the 7 states in Chromium with the current files. Returns {state: 151 x 71 x 3 int array}."""
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "page.html").write_text(PAGE, encoding="utf-8")
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
                           cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    renders = {}
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=0.5)
                break
            except Exception:
                time.sleep(0.05)
        url = f"http://127.0.0.1:{port}/tests/out/aero-caption/page.html"
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": 151, "height": 71}, device_scale_factor=1)
            page.goto(url)
            page.wait_for_load_state("load")
            page.evaluate("document.fonts.ready")

            def snap():
                png = page.screenshot(clip={"x": 0, "y": 0, "width": 151, "height": 71})
                return np.array(Image.open(BytesIO(png)).convert("RGB")).astype(int)

            def rest():
                page.mouse.move(140, 5)          # above the panel: nothing hovered
                page.wait_for_timeout(150)

            page.wait_for_timeout(300)
            rest()
            renders["normal"] = snap()
            for btn in ("min", "max", "close"):
                box = page.locator(f"#p .wc-{btn}").bounding_box()
                page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                page.wait_for_timeout(150)
                renders[f"{btn}_hover"] = snap()
                page.mouse.down()
                page.wait_for_timeout(150)
                renders[f"{btn}_pressed"] = snap()
                page.mouse.up()
                rest()
            browser.close()
    finally:
        srv.terminate()
    return renders


def main():
    renders = render_all(8765)
    back = g.load(g.BACKDROP)
    cols = np.ones(back.shape[:2], dtype=bool)
    cols[:, -1] = False                      # the last column of the shifted captures wraps; not compared
    refs = {"normal": [back]}
    for name, (f1, f2) in g.STATES.items():
        refs[name] = [g.load(f1), g.load(f2)]

    report = {}
    failed = False
    print(f"{'state':14s} {'vs shot 1':>10s} {'vs shot 2':>10s} {'max diff':>9s} {'cursor px':>10s} {'neither':>8s}")
    for state in STATE_NAMES:
        render = renders[state]
        Image.fromarray(render.astype(np.uint8)).resize((151 * 4, 71 * 4), Image.NEAREST).save(OUT / f"render-{state}.png")
        if state == "normal":
            d = np.abs(render - refs["normal"][0]).max(axis=2)
            bad = int(((d > 0) & cols).sum())
            report[state] = {"vs_normal_mismatch": bad, "max_diff": int(d[cols].max())}
            failed |= bad > 0
            print(f"{state:14s} {bad:>10d} {'-':>10s} {int(d[cols].max()):>9d} {'-':>10s} {'-':>8s}")
            continue
        o1, o2 = refs[state]
        agree = np.abs(o1 - o2).max(axis=2) <= 2
        cursor = (~agree) & cols
        m1 = (np.abs(render - o1).max(axis=2) > 0) & agree & cols
        m2 = (np.abs(render - o2).max(axis=2) > 0) & agree & cols
        neither = int((cursor & (np.abs(render - o1).max(axis=2) > 0) & (np.abs(render - o2).max(axis=2) > 0)).sum())
        max_agree = int(np.abs(render - o1).max(axis=2)[agree & cols].max())
        report[state] = {"vs_shot1_mismatch": int(m1.sum()), "vs_shot2_mismatch": int(m2.sum()),
                         "max_diff_on_agreeing_pixels": max_agree, "cursor_pixels": int(cursor.sum()),
                         "render_matches_neither_shot_at_cursor_pixels": neither}
        failed |= bool(m1.sum() or m2.sum() or neither)
        print(f"{state:14s} {int(m1.sum()):>10d} {int(m2.sum()):>10d} {max_agree:>9d} {int(cursor.sum()):>10d} {neither:>8d}")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("\nRESULT:", "FAIL" if failed else "PASS (every compared pixel is identical)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
