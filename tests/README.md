# tests/

Tools for checking the MiniWin site. Python 3 and Playwright for Python are needed for the browser tools:

    pip install playwright && python3 -m playwright install chromium

Serve the site root first (the folder that holds `index.html`), in a second terminal:

    python3 -m http.server 8000

## Tools

| Script | What it checks | Run |
|---|---|---|
| `check_build.py` | CSS bundles and `looks-registry.js` are up to date (no browser) | `python3 tests/check_build.py` |
| `smoke.py` | Five layouts load without JavaScript errors; labels and the dropdown value are right | `python3 tests/smoke.py http://127.0.0.1:8000` |
| `demo_new_look.py` | The README's "Adding a layout" steps, end to end, on a temporary copy | `python3 tests/demo_new_look.py` and `... --no-guide` |
| `neon_check.py` | One look (`neon-test`) in the Layout menu, BIOS popup, layout guide, header and background (used by the demo) | `python3 tests/neon_check.py http://127.0.0.1:8000` |
| `snap.py` | Captures every layout's UI state: classes, labels, dropdown, BIOS items and help, guide, and what each switch does | `python3 tests/snap.py http://127.0.0.1:8000 out/site.json` |
| `compare.py` | Compares two `snap.py` captures and separates the intended differences from regressions | `python3 tests/compare.py before.json after.json` |
| `textcmp.py` | Text metrics (section padding, eyebrow, heading, paragraph) of MiniDAW against MiniWin, at two widths and three looks | `python3 tests/textcmp.py http://127.0.0.1:8000` |
| `shots.py` | Screenshots of the first section of MiniDAW and MiniWin, for a visual check | `python3 tests/shots.py http://127.0.0.1:8000 out/shot` |
| `layout_parity.py` | MiniDAW and MiniWin boxes: same left edge, width and top within the section (3 widths, 3 looks) | `python3 tests/layout_parity.py http://127.0.0.1:8000` |
| `style_audit.py` | Computed styling of every class that both pages use (colours, borders, shadows, fonts, spacing); also the root backgrounds | `python3 tests/style_audit.py http://127.0.0.1:8000` |
| `tag_audit.py` | The same for bare HTML tags (h1, h2, p, a, strong, footer...) in the hero, first section and footer | `python3 tests/tag_audit.py http://127.0.0.1:8000` |
| `scrollbar_audit.py` | Which scrollbar rules apply to each page, and crops of both scrollbars at 2x | `python3 tests/scrollbar_audit.py http://127.0.0.1:8000` |
| `window_audit.py` | Every window (panel), title bar and window body, by computed style, with a crop of one window | `python3 tests/window_audit.py http://127.0.0.1:8000` |
| `bar_audit.py` | The sub-bar: its box, the logo, the nav and the links (position, size, padding) | `python3 tests/bar_audit.py http://127.0.0.1:8000` |
| `nav_audit.py` | Which CSS rules set the nav's overflow on each page, and whether their media queries apply | `python3 tests/nav_audit.py http://127.0.0.1:8000` |
| `structure_audit.py` | The sections of both pages in order, with headings and heights, to see which components each page has | `python3 tests/structure_audit.py http://127.0.0.1:8000` |
| `scroll_layout.py` | Both views: the two bars at the top, the scrollbar of the content area starts directly under the second bar, the page itself does not scroll, the navigation links scroll the content area and mark their section, and the page ends with its footer (`SCROLL_W` / `SCROLL_H` set the window size) | `python3 tests/scroll_layout.py http://127.0.0.1:8000 luna system6` |
| `bar_by_look.py` | The MiniDAW bar against MiniWin's header for every layout (background, border, shadow, height, links; the logo is shown but differs by design) | `python3 tests/bar_by_look.py http://127.0.0.1:8000` |
| `settings_layout.py` | The settings window in the MiniDAW view and in the MiniWin view: same position and size, title bar below the second bar (default 903 x 961; pass a width and height to test another size) | `python3 tests/settings_layout.py http://127.0.0.1:8000 [width height]` |
| `settings_views.py` | The settings window stays open when the view changes (MiniDAW, MiniWin, Home, Theme Test) and closes everywhere; there is no Home button; the MiniDAW bar is dimmed under the layer like MiniWin's bar (default 903 x 961) | `python3 tests/settings_views.py http://127.0.0.1:8000 [width height]` |
| `shell_views.py` | Every view (Home, MiniDAW, Theme Test, MiniWin) with the same rules: the scroll box starts under the last bar, has a scrollbar where it has content, the window does not scroll, the MiniWin frame is hidden on the other views, and there is no Home button (903 x 961 and 1845 x 960) | `python3 tests/shell_views.py http://127.0.0.1:8000 [width height]` |
| `aero_glow_unblend.py` | Back-calculates the hover and pressed light of the Aero caption buttons from the reference screenshots: light colour, peak intensity, falloff | `python3 tests/aero_glow_unblend.py` |
| `aero_caption_build.py` | Builds the Aero caption sprites and `41b-aero-caption-pixels.css` from the 13 references; `--calibrate N` tunes the light against Chromium | `python3 tests/aero_caption_build.py [--calibrate 3]` |
| `aero_caption_check.py` | Renders the Aero caption buttons in Chromium (the site's bundle, hover and pressed) and compares every state with its screenshots | `python3 tests/aero_caption_check.py [port]` |
| `luna_caption_build.py` | Builds the Luna caption sprites and `41c-luna-caption-pixels.css` from the 13 Luna references; where the two shots of a state disagree (the cursor), keeps the pixel the other shots and the button's own colours support | `python3 tests/luna_caption_build.py` |
| `luna_caption_check.py` | Renders the Luna caption buttons in Chromium (the site's bundle, hover and pressed) and compares the group with its 13 references | `python3 tests/luna_caption_check.py [port]` |
| `views_load.py` | Every home page view opens with its body class and text, Korean texts are translated (Utility, one tool), F1 in OldRetro mode gives no error, and the JavaScript bytes of a cold home load | `python3 tests/views_load.py http://127.0.0.1:8000` |
| `css_cascade.py` | Computed styles of every element for every look and page: `snapshot` before and after a CSS change, then `compare`; a difference is a change of what is shown | `python3 tests/css_cascade.py snapshot http://127.0.0.1:8000 before.json` |
| `measure_text.py` | Prints the computed text styles of the MiniDAW and MiniWin headings (debugging aid for `textcmp.py`) | `python3 tests/measure_text.py http://127.0.0.1:8000` |

Output files go to `tests/out/` (ignored by git).

The Aero caption references are in `tests/refs/aero-caption/` (13 screenshots: `normal.png` plus two per state; `chrome_` captures sit one pixel to the right of the frame and are shifted back by the scripts). `aero_caption_check.py` needs Playwright, like the other browser tools.

The Luna references are in `tests/refs/luna-caption/`: the normal state (`WINXP_LUNA_WCB.png`) and six states, each with two shots (`_L` and `_R`, the cursor left or right of the button). The group is 67 x 21 px at x 19, y 16 of the 117 x 61 shot.

The browser tools run Chromium with scrollbars shown (headless Chromium hides them by default), so the scrollbar and window checks see what a visitor sees.

## Before and after a change

To check that a refactor changes nothing unintended:

1. Serve the original site on one port and the changed site on another (for example, a copy of the commit before the change, and the working tree).
2. `python3 tests/snap.py http://127.0.0.1:8001 out/before.json` and the same for the changed site into `out/after.json`. Run them one after another, not at the same time, so the timing stays stable.
3. `python3 tests/compare.py out/before.json out/after.json`. The output lists regressions first; the intended differences are listed separately.

A full capture takes about 25 minutes (about 200 page loads). `compare.py` only needs the two JSON files.

## Known limits

- The captures wait for each look's CSS bundle to load before reading the page. If a machine is slow, a capture can still be taken too early; rerun it when `compare.py` reports differences in fonts or background colours only.
- Playwright blocks requests to other hosts, so the Google Fonts and jsDelivr files are not loaded. Text may look different from a real browser, but the same fallback fonts are used on both sides of a comparison.
