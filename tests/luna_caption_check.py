#!/usr/bin/env python3
"""Check the Luna caption buttons against the 13 reference screenshots, pixel for pixel, in Chromium.

The page loads the site's own bundle (miniwin/css/bundles/luna.css), puts the window's markup (the same spans as
index.html) on the normal screenshot (tests/refs/luna-caption/WINXP_LUNA_WCB.png) at the screenshot's position, then
hovers or presses each button and takes a 117 x 61 screenshot. The title bar's own background is turned off, so the
screenshot's blue shows through, as in the reference.

The group (67 x 21) is compared with its two shots per state: where the two shots agree, the render must match them
exactly; where they disagree (the cursor is in one of them), the render must equal one of the two. Outside the group
the render must equal the normal screenshot (the references there also show the cursor and, on close, its tooltip,
so only the normal state is compared outside the group).

Run:   python3 tests/luna_caption_check.py [port]
Needs: pip install playwright && python3 -m playwright install chromium
Output: tests/out/luna-caption/ (page.html, render-<state>.png, report.json). Exit 1 on any mismatch.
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
import luna_caption_build as g  # noqa: E402

OUT = HERE / "out" / "luna-caption"
W, H = 117, 61
# The window: its title bar top is at y 10 and its right edge at x 91, so right: 5px puts the group at x 19..85, y 16..36
PANEL = {"left": 0, "top": 10, "width": 91}

PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Luna caption check</title>
<link rel="stylesheet" href="/miniwin/css/bundles/luna.css">
<style>
html,body{margin:0;padding:0;width:117px;height:61px;overflow:hidden}
body{position:relative;background:none}
#bg{position:absolute;left:0;top:0;width:117px;height:61px;display:block}
#p.panel{position:absolute;left:0;top:10px;width:91px;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}
#p .panel-head{background:none;border:0;border-radius:0;box-shadow:none;color:transparent}
/* the reference is still: no transitions or entrance motion */
*,*::before,*::after{animation:none !important;transition:none !important}
</style></head>
<body class="luna-mode">
<img id="bg" src="/tests/refs/luna-caption/WINXP_LUNA_WCB.png" alt="">
<div id="p" class="panel"><div class="panel-head" aria-hidden="true"><span class="wc" aria-hidden="true"><span class="wc-b wc-min"><svg class="g-std" viewBox="0 0 10 10"><path d="M2 6.5h6"/></svg></span><span class="wc-b wc-max"><svg class="g-std" viewBox="0 0 10 10"><rect x="2.5" y="2.5" width="5" height="5"/></svg></span><span class="wc-b wc-close"><svg class="g-std" viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5"/></svg></span></span></div></div>
</body></html>
"""

STATE_NAMES = ["normal"] + list(g.STATES)


def render_all(port):
    """Render the normal state and every hover and press in Chromium. Returns {state: 117 x 61 x 3 int array}."""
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
        url = f"http://127.0.0.1:{port}/tests/out/luna-caption/page.html"
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
            page.goto(url)
            page.wait_for_load_state("load")
            page.evaluate("document.fonts.ready")

            def snap():
                png = page.screenshot(clip={"x": 0, "y": 0, "width": W, "height": H})
                return np.array(Image.open(BytesIO(png)).convert("RGB")).astype(int)

            def rest():
                page.mouse.up()
                page.mouse.move(110, 55)                # away from the buttons: nothing hovered
                page.wait_for_timeout(120)

            rest()
            renders["normal"] = snap()
            for btn in ("min", "max", "close"):
                box = page.locator(f"#p .wc-{btn}").bounding_box()
                cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
                page.mouse.move(cx, cy)
                page.wait_for_timeout(120)
                renders[f"{btn}_hover"] = snap()
                page.mouse.down()
                page.wait_for_timeout(120)
                renders[f"{btn}_pressed"] = snap()
                page.mouse.up()
                rest()
            browser.close()
    finally:
        srv.terminate()
    return renders


def group_box(arr):
    return arr[g.GY0:g.GY0 + g.GH, g.GX0:g.GX0 + g.GW]


def main(argv):
    port = int(argv[0]) if argv else 8766
    renders = render_all(port)
    normal = g.group(g.NORMAL)
    outside = np.ones((H, W), dtype=bool)
    outside[g.GY0:g.GY0 + g.GH, g.GX0:g.GX0 + g.GW] = False
    back = np.array(Image.open(g.REF / g.NORMAL).convert("RGB")).astype(int)

    report = {}
    failed = False
    print(f"{'state':14s} {'vs shot L':>10s} {'vs shot R':>10s} {'cursor px':>10s} {'neither':>8s} {'outside':>8s}")
    for state in STATE_NAMES:
        render = renders[state]
        Image.fromarray(render.astype(np.uint8)).resize((W * 4, H * 4), Image.NEAREST).save(OUT / f"render-{state}.png")
        rg = group_box(render)
        if state == "normal":
            bad_group = int((np.abs(rg - normal).max(axis=2) > 0).sum())
            bad_out = int(((np.abs(render - back).max(axis=2) > 0) & outside).sum())
            report[state] = {"group_mismatch": bad_group, "outside_mismatch": bad_out}
            failed |= bad_group > 0 or bad_out > 0
            print(f"{state:14s} {'-':>10s} {'-':>10s} {'-':>10s} {bad_group:>8d} {bad_out:>8d}")
            continue
        first, second = g.group(g.STATES[state][0]), g.group(g.STATES[state][1])
        agree = np.abs(first - second).max(axis=2) == 0
        m1 = int(((np.abs(rg - first).max(axis=2) > 0) & agree).sum())
        m2 = int(((np.abs(rg - second).max(axis=2) > 0) & agree).sum())
        cursor = ~agree
        neither = int((cursor & (np.abs(rg - first).max(axis=2) > 0) & (np.abs(rg - second).max(axis=2) > 0)).sum())
        bad_out = int(((np.abs(render - back).max(axis=2) > 0) & outside).sum())
        report[state] = {"vs_shot_L_mismatch": m1, "vs_shot_R_mismatch": m2, "cursor_pixels": int(cursor.sum()),
                         "neither_shot_at_cursor_pixels": neither, "outside_group_mismatch": bad_out}
        failed |= bool(m1 or m2 or neither or bad_out)
        print(f"{state:14s} {m1:>10d} {m2:>10d} {int(cursor.sum()):>10d} {neither:>8d} {bad_out:>8d}")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("\nRESULT:", "FAIL" if failed else "PASS (every compared pixel matches)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
