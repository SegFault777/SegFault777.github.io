# Latest results

Run on the final code (version 1.1), Chromium 158 through Playwright, against a local copy of the site.

| Check | Result |
|---|---|
| `check_build.py` | CSS bundles and `looks-registry.js` up to date; no unbalanced brackets |
| `smoke.py` | 5 of 5 layouts load with no JavaScript errors; labels and dropdown values correct |
| `demo_new_look.py` | PASS: a new look added with the README steps shows in the Layout menu, BIOS popup, layout guide, header, and with its own background |
| `demo_new_look.py --no-guide` | PASS: the same look without guide text still gets a button and works |
| `layout_parity.py` | MiniDAW and MiniWin hero and first section: same left edge, width and top within each section, at 1845, 1100 and 390 px, under Luna (Korean), Aero (English) and Retro (Korean). 0 differing boxes. The heading-wrap and tag-width differences are content, shown as notes. |
| `textcmp.py` | MiniDAW and MiniWin section text metrics identical (0 differing parts) at 1100 px and 390 px, under aero, retro and modern-glass |
| `snap.py` + `compare.py` (baseline vs refactor, 30 layouts, 150 dropdown switches, 30 BIOS picks) | No unexpected differences. The differences are the intended ones listed in `compare.py`: layout guide order, BIOS order, BIOS help text for looks that had none, OldRetro saved flag for System 6 / NeXTSTEP / OS/2 / BeOS from the dropdown, and Plastik from the BIOS keeping OldRetro. |

Capture timing: a few rows in `compare.py` are reported as "capture timing". In those rows the page was read before the look's CSS had been applied, so the body background showed the previous look for a moment. A sampled check (`bg_probe.py` / `switch_probe.py`, sampled every 250-500 ms) showed both sites reach the same final values. A re-capture would confirm this.

## Visual parity audit: MiniWin and MiniDAW

Found with `style_audit.py`, `tag_audit.py`, `scrollbar_audit.py`, `window_audit.py`, `bar_audit.py`, `nav_audit.py` and
`structure_audit.py`, and fixed:

| Difference | Cause | Fix |
|---|---|---|
| Scrollbar track: MiniDAW white, MiniWin black | The Win9x track is transparent; the MiniWin view's black background showed through | White base under the Win9x track dither (`12-retro-scrollbar.css`). This changes the MiniWin look too: its track was black and silver, it is now the classic white and silver. |
| MiniDAW bar 8px to the left; its wrap 332px instead of 324px | `width: 100vw` counts the 16px scrollbar | `width: 100%` (the page is full width now) |
| MiniDAW nav clipped (`overflow: auto`) at desktop widths | MiniWin's nav gets `visible` from a rule for `body > header.top .nav`, which does not match MiniDAW's header | The same rule for the MiniDAW bar (861px and up) |
| MiniDAW windows without minimise, maximise and close | Only MiniDAW's demo window had them | The same controls added to the four main title bars |

Checked and equal: window bodies and title bars (`panel`, `panel-head`), buttons, tags, eyebrows, headings and
paragraphs (font, size, colour, spacing), section spacing, hero position, bar height and gradient, and the sticky or
pinned behaviour of the bar.

Remaining differences, all content or brand, not styling:

- Logo: MiniWin shows its image wordmark, MiniDAW its text wordmark (`MINI` + `DAW`).
- Hero: MiniWin has its monitor picture and the credit line under it; MiniDAW has no picture.
- MiniWin has a divider rule (`.rule`) once, in its terminal section.
- MiniWin has seven content sections, MiniDAW five. Footer heights follow the footer text.
- MiniDAW keeps 75vh of space after the footer (`padding-bottom` in `site.css`): the scroll spy needs it so that the last
  section heading can reach the line under the bar.
- The scrollbar thumb length follows the page length.

## Bars and scrolling: MiniDAW and MiniWin

Found with `bar_by_look.py` and `scroll_layout.py`, and fixed:

| Problem | Cause | Fix |
|---|---|---|
| The MiniDAW bar stayed in the Retro look on System 6, NeXTSTEP, OS/2, BeOS and Plastik (grey, 55 px, black borders) | Those looks style the bar with `body > header.top` (a direct child of body). The MiniDAW bar was inside `<main>`, so no rule matched it | The MiniDAW bar is now a direct child of body, like MiniWin's header. Result: 29 of 29 layouts match MiniWin's bar (logo excepted, by design). |
| The scrollbar ran from the top of the window, beside both bars (MiniDAW and MiniWin) | Each view scrolled the whole page | Both bars stay at the top, and only the content below them scrolls. MiniDAW: `#minidaw` is the scrolling box. MiniWin: inside its frame, the content below the header is the scrolling box (`.page-scroll`, `css/foundation/02a-frame-scroll.css`). The scrollbar starts directly under the second bar in both. |

Side changes this needed, all checked:

- `miniwin/js/core/nav.js` reads its positions from the box that scrolls (the box only inside a frame; the standalone page is unchanged).
- `site/js/views/minidaw-bar.js` no longer pins the bar by script; it marks the section and scrolls its view.
- `site/js/core/theme-sync.js` does not copy the frame-only `in-frame` class to the home page (this was a regression, found by `views_check` and fixed).

Checked after the change: the scrollbar position in MiniDAW and MiniWin (Luna, System 6, Aero, Modern Glass); the navigation links in both views; the standalone MiniWin page still scrolls the window; the home view has the same body display and scrolling as the baseline; switching between the home and MiniDAW views; layout parity; text metrics; smoke test; build check.

Not re-run in this round: the full baseline comparison (`snap.py` + `compare.py`, about 25 minutes). It covers the static state and the switching results, and does not cover scrolling, so run it again before release.

## Settings window and page end: MiniDAW and MiniWin

Found with `settings_layout.py` (at 903 x 961, the size of the screenshots) and `scroll_layout.py`, and fixed:

| Problem | Cause | Fix |
|---|---|---|
| MiniDAW settings: the window was 885 px tall and its title bar was covered by the second bar. MiniWin's window was 831 px and sat below the bar. | The settings layer covered the full screen (`inset: 0`), so it also covered the header and the bar. The window was centred on the whole screen, not on the area below the header. | The layer starts under the header, as the MiniWin frame does (`top: var(--site-header-h)`). The header's bottom is measured when the settings open. Result: the same window in both views (887 x 831 at y=118, title bar visible). The baseline fails this check (871 x 885 at y=64 against 871 x 831). |
| MiniDAW scrolled past its footer into an empty area (75 vh) | The space was added so that the last section heading could reach the line under the bar | Removed. The page ends with the footer, as MiniWin's does. The last section is still marked active at the end. |

Checked: MiniWin's page ends at its footer too; the navigation, the bars and the scrollbar positions are unchanged; layout parity and smoke tests pass.

Left as it was (a design difference, not changed): the area around the settings window. In the MiniWin view the settings backdrop covers the frame; in the MiniDAW view (as on Home) the layer is transparent, so the page shows around the window.

## Settings across views, Home button, dim layer

Found from the screenshots and fixed:

| Problem | Cause | Fix |
|---|---|---|
| MiniDAW settings: the second bar was not dimmed (MiniWin's is) | The MiniDAW bar is a flex item with `z-index: 9999` (from the header styling), so it stacked above the settings layer (`z-index: 1000` after this change) | The two bars have `z-index: auto` in the MiniDAW view. The second bar now reads the same colour as MiniWin's (90, 92, 98) under the layer. |
| Settings disappeared when going from MiniWin back to MiniDAW, Home or Theme Test | The router removed the settings layer on every view change, and the frame's window was hidden with its view | The open state is one value (`Site.state.settingsOpen`), set by the gear and by the frame's open and close messages. Views change the layer, not the window: the window stays open on every view, drawn in the frame over MiniWin and in the layer elsewhere. |
| The Home button covered the settings window | The Home button showed on every view | It is hidden while the settings are open (all views), and shown again when they close. |

Checked: the window stays open through MiniWin, MiniDAW, Home and Theme Test, and closes on all of them; the Home button is
hidden while it is open and shown on the three views when it is closed; the window geometry, the bars, the scrolling and
the standard checks still pass.

Now the same on both pages: the dim layer under the settings window covers the page from the bottom of the header
down, including the second bar, in MiniWin and in MiniDAW (the earlier note about the background is resolved).

## The page shell: one module for every view

Requested: no Home button at all; the Theme Test scrollbar the same as the others; and the page shell moved into shared
modules instead of rules per view.

What changed:

- `site/css/shell.css` (new): the shell rules for every view. The bars stay at the top, the settings layer sits under
  the header, and only the box of the view on screen scrolls. The view rules that were in `site.css` moved here.
- `site/js/core/shell.js` (new): the one module that switches the views, owns the settings window (open across views),
  the header height, and knows the scrolling box of each view. The router only maps links and URLs to it; the gear only
  asks it to open the settings; the root bridge reports the frame's open and close to it.
- The Home button is removed (its element, its CSS, and its references). The Home link in the nav is the way back.
- Theme Test's box is full width, so its scrollbar starts under the header and sits at the window edge; its 900 px
  column is inside the box.

Found while doing it: on the first load the MiniWin frame was switched into the settings layer, so MiniWin's own page
showed on Home. The cause was `classList.toggle(name, undefined)`, which toggles. Fixed by using booleans, and the state
now starts with `settingsOpen: false`. `shell_views.py` now also checks that the frame stays hidden on the other views.

Checked: `shell_views.py` (all four views at 903 x 961 and 1845 x 960), `settings_views.py`, `settings_layout.py`,
`scroll_layout.py`, `layout_parity.py`, the smoke and build checks. The shell class appears once after repeated switches.
