"""The page shell, checked on every view (Home, MiniDAW, Theme Test, MiniWin), with the same rules:

- the bars stay at the top, and the box of the view on screen starts directly under the last bar;
- that box has a scrollbar and scrolls; the window itself does not scroll;
- there is no Home button (the Home link in the nav is the way back).

usage: python3 tests/shell_views.py http://127.0.0.1:8000 [width height]   (default 903 x 961 and 1845 x 960)
"""
import os, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1].rstrip('/')
SIZES = [(int(sys.argv[2]), int(sys.argv[3]))] if len(sys.argv) > 3 else [(903, 961), (1845, 960)]
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
# view name -> (url, scrolling box, the last bar above it)
VIEWS = [('home', '/index.html', '#home', 'body > header.top'),
         ('minidaw', '/index.html#minidaw', '#minidaw', '.md-bar'),
         ('themetest', '/index.html#themetest', '#themeTest', 'body > header.top'),
         ('miniwin', '/index.html#miniwin', None, 'body > header.top')]
failed = 0
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    for vw, vh in SIZES:
        print(f'== {vw} x {vh}')
        for name, url, box_sel, bar_sel in VIEWS:
            ctx = b.new_context(viewport={'width': vw, 'height': vh}); ctx.add_init_script(INIT)
            page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            page.goto(BASE + url, wait_until='load'); page.wait_for_timeout(1200)
            home_button = page.evaluate("!!document.getElementById('backHome')")
            if name == 'miniwin':
                page.frames[1].wait_for_function("!document.documentElement.classList.contains('look-pending')")
                fr = page.evaluate("(() => { const f = document.getElementById('miniwinFrame').getBoundingClientRect(); const h = document.querySelector('body > header.top').getBoundingClientRect(); return { top: Math.round(f.top), bar: Math.round(h.bottom), h: Math.round(f.height) }; })()")
                ok = abs(fr['top'] - fr['bar']) <= 1 and fr['h'] > 0 and not home_button
                print(f"  {name:10s} frame starts at y={fr['top']}, header ends at y={fr['bar']}, Home button: {'present' if home_button else 'none'} -> {'OK' if ok else 'FAIL'}")
            else:
                frame_hidden = page.evaluate("getComputedStyle(document.getElementById('miniwinView')).display === 'none'")
                m = page.evaluate("""([boxSel, barSel]) => { const box = document.querySelector(boxSel), bar = document.querySelector(barSel);
                  const b = box.getBoundingClientRect(), r = bar.getBoundingClientRect();
                  box.scrollTop = 0;
                  const scrollable = box.scrollHeight > box.clientHeight;
                  box.scrollTop = box.scrollHeight;
                  const atEnd = box.scrollTop > 0;
                  return { boxTop: Math.round(b.top), barBottom: Math.round(r.bottom), scrollbar: box.offsetWidth - box.clientWidth,
                           scrollable, atEnd, windowScroll: Math.round(window.scrollY), overflow: getComputedStyle(box).overflowY }; }""", [box_sel, bar_sel])
                page.mouse.wheel(0, 400); page.wait_for_timeout(200)
                win = page.evaluate("Math.round(window.scrollY)")
                # Home is one screen of content: it scrolls only if it is taller than the window (as before the shell)
                needs_scroll = name != 'home' or m['scrollable']
                ok = (abs(m['boxTop'] - m['barBottom']) <= 1 and (not needs_scroll or (m['scrollbar'] > 0 and m['atEnd']))
                      and win == 0 and m['windowScroll'] == 0 and not home_button and frame_hidden)
                print(f"  {name:10s} box starts at y={m['boxTop']}, last bar ends at y={m['barBottom']}, scrollbar {m['scrollbar']}px, "
                      f"scrolls: {m['scrollable']}, window scroll {win}, MiniWin frame hidden: {frame_hidden}, Home button: {'present' if home_button else 'none'} -> {'OK' if ok else 'FAIL'}")
            failed += 0 if ok else 1
            ctx.close()
    b.close()
print('failed checks:', failed)
sys.exit(1 if failed else 0)
