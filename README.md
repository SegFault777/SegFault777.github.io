# SegFault777.github.io — the MiniWin website

This repository is the website for **MiniWin**, a 32-bit x86 operating system written from scratch. The site
explains the project, shows the source, and lets visitors boot the real MiniWin disk image in their browser.
It is a static site: plain HTML, CSS and JavaScript with no build step.

## About MiniWin

MiniWin boots from a single 1 MB MBR disk image into a Windows-95-flavoured GUI. Its bootloader sets a 640×480
32-bit VBE mode, the kernel is freestanding C with no libc, and it includes a window manager, a Hangul input
method, an HTML5/CSS engine (MiniWeb), loadable `.mwp` programs, two NIC drivers, and a TCP/IP stack with TLS 1.2
for HTTPS. The OS has its own repository and README; this README covers only the website.

## Running the site locally

No tools are needed beyond a static file server, because some features (translation files, the demo disk image)
do not load over `file://`.

```bash
git clone https://github.com/SegFault777/SegFault777.github.io.git
cd SegFault777.github.io
python3 -m http.server 8000
```

Open `http://localhost:8000/index.html`.

## Deploying

In the repository settings, set **Pages** to serve the `main` branch from the root. Pushing to `main` updates the
site. All stylesheet and script URLs carry a `?v=` value (currently `1.22`); bump it when a file changes so browsers
reload it.

## What is on the page

| Section | Id | Purpose |
|---|---|---|
| Hero | `home` | Title, one-line summary, links |
| 01 / The project | `about` | What MiniWin is |
| 02 / Features | `features` | Bootloader, display, kernel, desktop, apps, MiniWeb, HTML5 engine, `.mwp` programs |
| 03 / Build | `build` | Build and QEMU commands, with a terminal-style window |
| 04 / Networking | `networking` | NIC drivers, ARP/IPv4/UDP, DHCP/DNS, TCP, TLS 1.2 |
| 05 / Get it | `download` | Disk image, source archive, repository and README links |
| 06 / Try it | `demo` | Boot MiniWin in the browser (see below) |

The navigation bar highlights the section you are reading. The Retro/Modern switch in the header and the
settings window control the look (see *Layouts*).

### Section 06: the browser demo

The demo boots `assets/os-image.img` (the 1 MB MiniWin disk image) in the [v86](https://github.com/copy/v86)
x86 emulator, with **32 MB of RAM** and 8 MB of video memory.

- `js/ui/demo.js` downloads the emulator only when **Start** is pressed. It looks for the emulator files in
  `vendor/v86/` first and falls back to the jsDelivr CDN. To pin a version or work offline, copy `libv86.js`,
  `v86.wasm`, `seabios.bin` and `vgabios.bin` into `vendor/v86/` (see `vendor/v86/README.md`).
- The keyboard and mouse are attached to the emulator only after the screen is clicked, so the page keeps its own
  keys until then. Press Esc to release the mouse.
- The demo has no network connection, so MiniWeb cannot open pages in it.
- The kernel refuses to start with less than 9392 KB of RAM (`VGA_MIN_RAM_KB` in the OS source), so the memory size
  must stay above that.
- The kernel is built with the compiler's default `-m32` target, which emits CMOV (a P6 instruction). The emulated
  CPU therefore has to be P6-class.

## Utility

The Utility tab holds small tools that run in the browser. The search box above the cards filters them: a tool is shown when every word typed appears in its name, its text or its keywords (English and Korean).

| Tool | Id | Purpose |
|---|---|---|
| GitHub Random Pages | `githubrandom` | Random public GitHub repository links |
| GitHub Repository Inspector | `githubinspector` | Stars, languages, license, release, last commit and README of a repository |
| Hex / Binary Viewer | `hexviewer` | Hex and ASCII view of a file, values at an offset, search and copy; disk images also show MBR partitions |
| Base Converter | `baseconverter` | One number as binary, octal, decimal, hexadecimal and ASCII, and as 8, 16, 32 and 64-bit signed and unsigned values with two's complement |
| Mini Translator | `minitranslator` | A short text translated between English, Korean, Japanese and more, with history and saved translations. The text is sent to the MyMemory translation service; the history stays in the browser. |
| Mini AI | `miniai` | A chat with a model from Gemini, Claude, GPT, Grok, DeepSeek or Qwen, with your own API key: the model, the thinking level, the temperature, the output length and the system instructions, and the tokens of every reply. Requests go straight to the provider (a proxy can be set for the providers that block browser calls). |
| Theme Playground | `themeplayground` | Make a theme of this site from CSS and JavaScript files, or import a theme zip; export a theme as a zip |

The Base Converter reads the prefixes `0x`, `0o` and `0b`, a plain number as decimal, and text in single quotes as ASCII (`'A'` is 65). Its range is 64 bits, from -2^63 to 2^64-1, and its arithmetic is exact (BigInt). A value that does not fit a width shows its low bits, as a C cast does, and the card says so. Its code is `site/js/views/base-converter.js` and the search is `site/js/views/utility-search.js`; their texts are the `bc*`, `utSearch*` and `utNone` keys of `site/js/data/main-i18n.js`. These texts exist in English, Korean and the Korean munhwaeo variant; other languages show English, as the Hex / Binary Viewer does.

### Themes (Theme Playground)

A theme is a set of files. Nothing has to be named in a fixed way, and the files are recognised by their type:

- `.css` files are applied to the site, in the order the `css` list of `theme.json` gives, then the other `.css` files in path order.
- `.js` files run on the page, in the same way (the `js` list). A theme imported from a zip asks for approval before its JavaScript runs, and asks again after that JavaScript changes. A theme made in the playground is trusted.
- Images and fonts (`png`, `jpg`, `gif`, `webp`, `svg`, `ico`, `woff`, `woff2`, `ttf`, `otf`) are assets. A CSS `url()` that names one, or `PlaygroundTheme.asset('path')` in JavaScript, gives its address.
- `theme.json` is optional: `{ "name": "...", "description": "...", "css": [...], "js": [...] }`. Without it, the zip's file name is the theme's name.
- Every other file is kept with the theme and listed, but not applied.
- A zip made by zipping a folder works: the folder becomes the root. Names that leave the theme (`../`) and system files are left out, and the report says so.
- Limits: 500 files and 30 MB unpacked. Zip64 and encrypted files are refused.
- Each CSS file is applied as its own style, so a CSS `@import` of another file in the theme is not resolved; list the files in the `css` order of `theme.json` instead. A `url()` must not contain spaces.

The site's own styles use stronger selectors (such as `html body.adwaita-mode`), so a theme rule needs `!important` or a more specific selector to win. Themes are kept in this browser (IndexedDB, which may be unavailable from `file://`); the active theme's id is in localStorage. A theme styles the whole site, the MiniWin window included. Once it is applied (Apply), it is listed in **Settings → Layout** under *Site themes*, and can be chosen there again. Choosing a built-in layout, or the header switch, turns it off. The theme's CSS reaches MiniWin as text by message, so MiniWin's own look shows wherever the theme does not restyle it. A theme with JavaScript reloads the page when it is turned on or off, since a running script cannot be taken back.

### Window parts

A window is a `.panel` with a title bar (`.panel-head`), and its controls are `.wc-b.wc-min`, `.wc-b.wc-max` and `.wc-b.wc-close` (MiniWin's own glyphs are the `svg.g-std` and `svg.g-breeze` inside them). The theme's CSS styles MiniWin's windows and controls as well as the site's. **Add window parts** in the Theme Playground writes `windows.css` (the control and window styles) and `windows.js` (an example window).

In a theme's script, `PlaygroundTheme.window({ title, status, body, buttons, parent })` makes a window with working controls and returns it. `buttons` adds controls of your own, each `{ text, title, onClick }`. Such a window is made by the script, so it shows on the site's pages; MiniWin runs the theme's CSS only, so a window that a script draws does not appear inside MiniWin.

## Layouts (themes)

The site has **32 layouts** plus an **OldRetro** mode (a DOS-style text shell with a BIOS-style setup screen: Display Mode, Language, Munhwaeo and Reduce motion, with every layout listed). Choose
one in **Settings → Layout**, or switch between Retro and Modern with the header toggle. Themes applied in the Theme Playground are listed there too, under *Site themes*. The OldRetro setup screen lists the built-in layouts only.

**Retro family:** Retro, OldRetro, Luna (Windows XP), Royale (Windows XP "Royale" colour scheme; not a default, chosen in Settings), Zune (the dark Windows XP "Zune" theme; not a default, chosen in Settings), Aqua (Mac OS X 10.0–10.3), Brushed Metal (Mac OS X Panther / Tiger, built on Aqua; not a default, chosen in Settings), System 6, NeXTSTEP, OS/2 (IBM OS/2 Warp 3 colours), BeOS (BeOS R5 colours), Platinum Lavender,
Platinum Lime, Platinum Magenta (Mac OS 9). NeXTSTEP uses exact colours sampled from a NeXTSTEP 3.x screen,
with the dock column on the right; its logo and application icons are not reproduced. OS/2 uses the exact colours
of an OS/2 Warp 3 screen; the Warp wallpaper and logo are not reproduced.

**Modern family:** Modern, Mid Aqua (Mac OS X 10.4–10.9), Modern Aqua (10.10–10.15), Material 1, Material 3, Holo, Plastik (KDE 3.5),
Modern Glass, Aero, Breeze, Flat, Flat Metro, Fluent, Adwaita, Mica, Oxygen, Sequoia, Liquid Glass, Neumorphism, Neobrutalism, Bento Grid.

Each visitor starts with a layout that matches their operating system:

| Device | Default layout |
|---|---|
| Windows 9x, or Windows NT 5.0 and lower (Win 95 – Win ME / Windows 2000 / Windows 2000 Server) | Retro |
| Windows NT 5.1 or 5.2 (Windows XP / Windows Server 2003) | Luna |
| Windows NT 6.0 or 6.1 (Windows Vista / Windows 7 / Windows Server 2008 / 2008 R2) | Aero |
| Windows NT 6.2 / 6.3 (Windows 8 / 8.1) | Flat Metro |
| Windows NT 10.0, build 10240 – 17763 (Windows 10 1507 – 1809), when the build is reported through Client Hints | Flat |
| Windows NT 10.0, build 18362 and later (Windows 10 1903 – 22H2) or when the build is unknown | Fluent |
| Windows NT 10.0 with the Windows 11 Client Hints (Windows 11 / Windows Server 2025) | Mica |
| Mac OS X 10.0 (Cheetah) – Mac OS X 10.3 (Panther) | Old Aqua |
| Mac OS X 10.4 (Tiger) – OS X 10.9 (Mavericks) | Mid Aqua |
| OS X 10.10 (Yosemite) – macOS 10.15 (Catalina) | Modern Aqua |
| macOS 11 (Big Sur) – macOS 15 (Sequoia) | Sequoia |
| macOS 26 (Tahoe), macOS 27 (Golden Gate) | Liquid Glass |
| Classic Mac OS, 68K (System 1 – Mac OS 7) | System 6 |
| Classic Mac OS 8 / 9 (PowerPC) | Platinum Lavender |
| NeXTSTEP | NeXTSTEP |
| OS/2 Warp 1 – Warp 4 | OS/2 |
| BeOS DR1 – R5 | BeOS |
| Android 4.0 – 4.4 | Holo |
| Android 5.0 – 8.1 | Material 1 |
| Android 9.0 – 11 | Material 2 |
| Android 12 and later, or an Android version the browser does not give | Material 3 |
| iOS, iPadOS | Sequoia |
| Linux (GNOME) | Adwaita |
| Anything else | Modern |

Not chosen automatically: OldRetro (only in special cases), Platinum Lime and Platinum Magenta, Modern Glass, Plastik,
Breeze and Oxygen (a KDE version cannot be detected), Neumorphism, Neobrutalism and Bento Grid. Browsers cannot report the classic Mac, NeXTSTEP, OS/2 and BeOS
systems reliably, so those are matched by the names their user agents contain. Safari and Chromium freeze the macOS
version at 10_15_7 in the user agent; Chromium's Client Hints give the real version, and Safari cannot tell Catalina
from Sequoia.

## Settings

The gear button opens the settings window. The **?** next to the Layout setting opens the layout guide: a window with a button for every layout (OldRetro included); a click shows its description as five labelled lines (motif, features, devices, pros and cons), in Korean or English.

| Item | Saved as | Notes |
|---|---|---|
| Layout | `miniwin-style` | Grouped into Retro and Modern |
| Language | `miniwin-language` | See *Languages* |
| Munhwaeo by default | `miniwin-kp-default` | Uses the North Korean standard Korean text set |
| Reduce motion | `miniwin-reduce-motion` | On by default on mobile devices and when the OS asks |

All values live in the browser's `localStorage`; nothing is sent to a server.

## Languages

Each language has one file in `i18n/`. A missing key falls back to the chosen language, then to English. The site
includes English, Korean, Munhwaeo (`ko-kp`), Spanish, Simplified and Traditional Chinese, Japanese, French,
German, Brazilian Portuguese, Italian, Russian, Vietnamese, Indonesian, Polish, Turkish, Dutch, Swedish, Ukrainian,
Arabic and Hindi.

The section 06 strings and the newest feature text are written in English and Korean; the other languages show
English for those keys until they are translated.

The interface text (navigation, section titles, buttons, the demo's labels and the settings window) is translated into every language listed above. The page's long explanatory paragraphs are translated into every language listed above. The detailed help texts (the munhwaeo note, the BIOS help) and the layout guide descriptions are still in Korean and English. The munhwaeo variant (ko-kp) is written in the North Korean standard orthography (for example 련결 and 로동 keep their initial ㄹ, and 화상, 기동, 페지 and 콤퓨터 are used).

## External resources

| Resource | Source | Used for |
|---|---|---|
| Silkscreen | Google Fonts | Platinum title font |
| Roboto | Google Fonts | Material font |
| Galmuri | jsDelivr | Bitmap font for the Retro family |
| Pretendard | jsDelivr | Font for Aqua and the modern layouts |
| v86 (fallback only) | jsDelivr | Emulator for section 06, if `vendor/v86/` is empty |

## Browser support and limits

- The glass refraction in Liquid Glass and Modern Glass uses an SVG filter, which looks best in Chromium-based
  browsers; other browsers show a blur.
- Chicago, Geneva, Helvetica Neue and Lucida Grande cannot be shipped on the web. They are used only if they are
  installed.
- On phones (640 px and narrower) the header becomes two rows, every control is at least 44 px tall, and the
  Settings window fits the screen.
- The demo needs a keyboard and a mouse; it works best on a computer.

## Adding a layout

Every layout is one entry in `looks.json`. The Layout menu, the BIOS popup, the layout guide and the header labels are all
built from that list, so a new layout needs no change to any script. Replace `NEWKEY` with your key (lowercase words joined
by `-`, for example `my-look`). Paths are inside `miniwin/`.

1. **Style it.** Create `css/themes/retro/NN-newkey.css` (or `themes/modern/`). Require the look's body class in every
   selector, for example `html body.modern-mode.NEWKEY-mode .panel { ... }`, so the rules only apply to this look.
2. **Import it.** Add an `@import` for the file to `css/main.css`. The order of the imports is the cascade order, so put
   the line where the file should have its priority.
3. **Register it.** Add an entry to `looks.json`, for example
   `{ "key": "NEWKEY", "label": "My Look", "side": "modern", "classes": ["NEWKEY-mode"] }`. `side` is `retro` or `modern`
   (the side of the header toggle). The fields are described in the `comment` at the top of the file.
4. **Describe it (recommended).** Add the layout guide texts for `NEWKEY` (motif, features, devices, pros, cons) in
   Korean and English to `js/ui/theme-help-data.js`. A look without them still gets a button, with its name only.
5. **Dropdown style (recommended).** Add `button.th-NEWKEY` rules to its own CSS file, as the other looks do.
6. **Build.** From `miniwin/`, run `python3 tools/build_css_bundles.py`. It regenerates `js/theme/looks-registry.js` and
   `css/bundles/NEWKEY.css`, and it prints a warning for anything left out in steps 4 and 5. Commit the generated files
   with your change. `python3 tools/build_css_bundles.py --check` verifies that they are up to date.

Optional, for a look that should behave like the glass looks: set `"glass": true` (the pointer highlight and the glass
refraction apply) or `"terrain": true` (the macOS terrain wallpaper applies). A look that needs its own BIOS help text
uses the key `biosHelp<help>` in `js/oldretro/settings-text.js`, where `help` is `"help"` in `looks.json` or the key in
PascalCase.

## Files

```
index.html                 home page shell (markup only): Home, MiniDAW, Theme Test, Utility (its tools and search box), the MiniWin iframe
site/css/site.css          styles of the home page shell
site/js/core/              state, bridge to the iframe, theme sync, router, language, phone menu, gear button, site theme and zip reading
site/js/views/             OldRetro home screen, logo ink, MiniDAW bar, the Utility tools and their search box
site/js/data/              texts of the home page and the MiniDAW view
site/js/main.js            starts the modules in order
assets/                    SegFault777 logo (black and white copies)
miniwin/index.html         the MiniWin site (also shown in the iframe)
miniwin/looks.json          the list of looks: the one place a layout is registered (see Adding a layout)
miniwin/css/main.css       cascade manifest: the import order is the priority order
miniwin/css/<group>/       foundation, typography, components, settings, motion, themes/retro, themes/modern, pages
miniwin/css/bundles/       one generated stylesheet per look plus all.css (every rule, used by the home page); tools/build_css_bundles.py, committed
miniwin/js/core/           namespace, i18n, section navigation, bridge to the parent page
miniwin/js/theme/          looks.js (helpers), looks-registry.js (generated), platform detection, motion, reveal, preferences, look controller
miniwin/js/oldretro/       OldRetro text shell, settings texts, settings and BIOS window, start-up
miniwin/js/ui/             layout guide, settings dropdowns, Modern text stagger, glass refraction, demo, logo fit
miniwin/i18n/              one translation file per language
miniwin/assets/            os-image.img (section 06), screenshots, logos
miniwin/vendor/v86/        optional local copy of the v86 emulator
miniwin/tools/             build_css_bundles.py: builds the bundles and looks-registry.js, checks looks.json
```

All scripts are classic (non-module) files that share the `window.MiniWin` / `window.Site` namespaces, so the site still
needs no build step except running `tools/build_css_bundles.py` after editing a stylesheet or `looks.json`.

## Version

Website version **1.22**. The OS version is in the MiniWin repository.

## License

This website is free software under the GNU General Public License, version 3 (GPL-3.0); see `LICENSE`.
Copyright (C) 2026 MiniWin Project. It comes with ABSOLUTELY NO WARRANTY. The MiniWin OS and the third-party files
it bundles have their own licenses, described in the MiniWin repository.
