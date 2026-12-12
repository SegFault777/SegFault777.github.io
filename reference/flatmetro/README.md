# Flat Metro reference

Reference sources for the Flat Metro look (Windows 8 / 8.1). The screenshots are not stored in this repository;
open the links below to see them. No page loads anything from this folder.

## Sources

| # | What it shows | Link | Used for |
|---|---|---|---|
| 1 | Windows 8.1 Region dialog, Format combo box highlighted | https://cs.wingarc.com/manual/svf/svf10/en/1156147.html | Closed select: white face, thin grey edge |
| 2 | Windows 8.x right-click menu, light-blue highlighted row | https://www.top-password.com/blog/windows-8-1-displays-menu-on-left-instead-of-right-side/ | Group separator colour |
| 3 | Windows 8.1 Explorer window: light-blue frame and title bar, centred title, caption buttons | https://www.oreilly.com/library/view/windows-8-1-the/9781449371777/ch06s05.html | Window frame, title bar, close box colour |
| 4 | Close button in the hover state: red with a white X | https://kishlaya.github.io/Windows-Web-8/ | Close button hover colour |
| 5 | Windows 8 combo box: disabled, editable and open lists, light-blue highlighted item | https://learn.microsoft.com/en-us/dotnet/desktop/wpf/controls/combobox | Dropdown list: white face, highlight and edge |
| 6 | Windows 8.1 Explorer window with a context menu; top-right caption buttons (minimise, maximise, close) | https://www.isunshare.com/windows-8/change-context-menu-location-on-windows-8-8.1.html | Caption buttons: size, position, glyph colour, close box |
| 7 | 6 × 4 px swatch of `#16499a`, supplied without a link | not recorded | Minimise and maximise hover colour |

Photo 2 is a context menu. The site has no right-click menu, so the photo only informs the dropdown details
(the separator line). The context menu in photo 6 is not used.

## Values used

Colours were read from the screenshots by pixel sampling. Values marked *estimate* are not in the screenshots.

| Element | Value | From |
|---|---|---|
| Window frame | `#75aadc`, 4 px on the sides and bottom, no top edge (the title bar starts at the top of the window) | 3 (colour); 4 px is an estimate. Photo 6 has a 1 px dark border instead. |
| Title bar | `#75aadc`, 27 px high, then a 1 px `#5b93d1` line (28 px in total), centred dark title | 6 (measured: 27 px blue, line on row 27, white from row 28) |
| Title text | `#000000` | estimate |
| Caption buttons (minimise, maximise) | 27 × 18 px, next to each other and next to the close box, on the top edge; background `#75aadc` | 6 (measured: the glyph centres are 27 px apart, so each box is 27 px wide) |
| Caption glyphs (minimise, maximise) | `#262727`. Minimise: an 8 × 2 px bar at (10, 10) inside its box. Maximise: a 10 × 8 px outline at (9, 4), 2 px top edge and 1 px on the other sides | 6 (matched pixel for pixel) |
| Caption hover (minimise, maximise) | background `#16499a`, glyph `#ffffff` | 7 (background); glyph colour is an estimate for contrast |
| Close button | 45 × 18 px (2.5 : 1), `#c75050`, glyph `#ffffff`. The X is 8 × 7 px, drawn as an SVG and shifted 1 px right and 1 px up; 784 of the 810 pixels of the box match photo 6 (SVG strokes cannot reproduce the pixel-art X exactly) | 6 and 3 (colour) |
| Caption position | all three on the top edge of the window; close box 7 px from the outer right edge (6 px of title colour and a 1 px border in photo 6) | 6 |
| Close button hover | `#da5a53`, glyph `#ffffff` | 4 |
| Select face | `#ffffff`, edge `#abadb3`, arrow black | 1, 5 |
| Select hover / focus edge | `#7eb4ea` / `#3399ff` | estimate |
| List face | `#ffffff`, edge `#acacac` | 5 |
| Highlight (hover and current item) | `#cbe8f6`, edge `#26a0da` | 5 |
| Group separator | `#d7d7d7` | 2 |
| Group caption text | `#6d6d6d` | estimate |
| Opening slide | 240 ms, ease-out, 10 px travel, revealed from the edge the list opens from | Windows 8.1 behaviour (estimate) |

Photo 6 shows a title bar colour of `#6badf6`. The site keeps `#75aadc` from photo 3 for the frame and title bar, and uses photo 6 for the size, position and glyphs.
The close button's default colour is the same in photos 3 and 6 (`#c75050`), and its hover colour follows photo 4.
With reduced motion on (`html.reduce-motion`), the opening slide is turned off.

## Where the code is

- `miniwin/css/themes/modern/55b-flatmetro.css`: window frame, title bar, caption buttons, dropdown lists and the opening slide.
- `miniwin/js/ui/settings-select.js`: opens the list, sets its direction (`data-dir`) and restarts the slide on each open.
