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
