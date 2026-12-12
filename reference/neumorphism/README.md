# Neumorphism reference

Reference sources for the Neumorphism look (soft UI: surfaces that look raised or pressed in one colour). The
screenshots are not stored in this repository; open the links below to see them. No page loads anything from this folder.

## Sources

| # | What it shows | Link | Used for |
|---|---|---|---|
| 1 | Mobile banking screens: cards, a red switch, a statistic dial and a bank card on soft raised surfaces | https://dribbble.com/shots/7994421-Skeuomorph-Mobile-Banking | Card and window surfaces, text colour, shadow look |
| 2 | Neumorphism UI kit: dropdowns, toggle switches, buttons and pop-up windows | https://ko.wikipedia.org/wiki/%EB%89%B4%EB%AA%A8%ED%94%BC%EC%A6%98#/media/%ED%8C%8C%EC%9D%BC:Neumorphism.jpg | Dropdown list, selected item, toggle switch, button shapes, accent colour |
| 3 | Photoshop and Adobe XD tutorial: explicit colours and shadow settings | https://www.youtube.com/watch?v=1d1X6DkIg3M | Page colour, raised gradient, large shadow (blur 30 px, offset 20 px) |
| 4 | Neumorphic UI elements with a central power button; red accent | https://www.magnific.com/kr/free-vector/neumorphic-design-user-interface-elements_12427645.htm#fromView=keyword&page=1&position=1&uuid=5e9a2ae7-6c78-4190-9972-9ee97f8abf7f&track=ais_hybrid&query=%EB%89%B4%EB%AA%A8%ED%94%BC%EC%A6%98+%EB%B2%84%ED%8A%BC | Alert colour, pressed (inset) buttons, round controls |

## Values used

Colours marked *from photo 3* are written in the tutorial. Colours marked *sampled* were read from the photos by pixel
sampling. Values marked *estimate* are not in the photos.

| Token | Value | From |
|---|---|---|
| Page colour | `#f2f3f7` | 3 |
| Raised surface | gradient `#e8ebf2` to `#f2f3f7` at 135 degrees | 3 |
| Large shadow | blur 30 px, offset 20 px | 3 |
| Shadow on the dark side | `#c3cad9` | estimate (chosen so the shadows show on the page colour) |
| Highlight on the light side | `#ffffff` | estimate |
| Small shadow | offset 4 px, blur 8 px | estimate |
| Pressed (inset) shadow | offset 4 px, blur 8 px, inside | estimate (photos 2 and 4 show pressed toggle tracks) |
| Accent (blue) | `#538ec9` | sampled from 2 (the selected item and toggle colour) |
| Alert (red) | `#f96666` | sampled from 4 (the red accent) |
| Text | `#3e4c5c` (body), `#2f3d50` (headings) | sampled from 1 (dark text) and estimate |
| Window radius | 28 px | estimate from 1 (cards) |
| List radius | 22 px | estimate from 2 (dropdown panel) |
| Button and pill radius | 999 px | 2 (pill buttons) |
| Orange (`#ef873c`) | not used | sampled from 1 (chart slice) |

## Decisions

- The accent is blue, from photo 2, because photo 2 is the control reference (dropdowns, toggles, buttons).
- Red is kept for alerts and the close button, as in photo 4.
- Pressed controls (the active navigation item, inputs, the terminal, hover on dropdown items) use an inset shadow.
- Dropdown lists open with a short soft fade and scale from the edge of their select, the same mechanism as the Flat Metro list.
  With reduced motion on (`html.reduce-motion`), it is turned off.

## Where the code is

- `miniwin/css/themes/modern/55d-neumorphism.css`: all Neumorphism rules, including the layout list entry (`button.th-neumorphism`).
- `miniwin/looks.json`: the registry entry (`neumorphism`, side `modern`).
- `miniwin/js/ui/theme-help-data.js`: the layout guide texts (Korean and English).
- `miniwin/js/oldretro/settings-text.js`: the OldRetro BIOS help text (Korean and English).
