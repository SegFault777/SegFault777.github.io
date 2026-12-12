"""Where the scrollbars start, and whether the navigation still works, in the MiniDAW view and the MiniWin view.

Both views should keep the two bars at the top and start the scrollbar of the content area directly under the second
bar. The scrollbar width depends on the layout (16px for the Win9x skin, 15px for native ones), so only its presence is checked. The navigation links should scroll the content area and mark the section they point to.

usage: python3 tests/scroll_layout.py http://127.0.0.1:8000 [look ...]
"""
import os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
BASE = sys.argv[1].rstrip('/')
LOOKS = sys.argv[2:] or ['luna', 'system6']
VW = int(os.environ.get('SCROLL_W', '1845')); VH = int(os.environ.get('SCROLL_H', '960'))
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','%s');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
failed = 0
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    for look in LOOKS:
        ctx = b.new_context(viewport={'width': VW, 'height': VH}); ctx.add_init_script(INIT % look)
        page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        page.goto(BASE + '/index.html#minidaw', wait_until='load')
        page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(900)
        md = page.evaluate("""() => { const bar = document.querySelector('.md-bar'), box = document.getElementById('minidaw');
          const br = bar.getBoundingClientRect(), xr = box.getBoundingClientRect();
          return { barBottom: Math.round(br.bottom), boxTop: Math.round(xr.top), boxBottom: Math.round(xr.bottom), scrollbarPx: box.offsetWidth - box.clientWidth,
                   pageScroll: Math.round(window.scrollY), boxOverflow: getComputedStyle(box).overflowY }; }""")
        page.screenshot(path=os.path.join(OUT, f'scroll_minidaw_{look}.png'))
        page.evaluate("document.querySelector('[data-md-jump=\"md-build\"]').click()"); page.wait_for_timeout(900)
        nav = page.evaluate("""() => ({ scrolled: Math.round(document.getElementById('minidaw').scrollTop), pageScroll: Math.round(window.scrollY),
          active: [...document.querySelectorAll('[data-md-jump].active')].map(a => a.getAttribute('data-md-jump')) })""")
        page.evaluate("(() => { const b = document.getElementById('minidaw'); b.scrollTop = b.scrollHeight; })()"); page.wait_for_timeout(300)
        end_md = page.evaluate("""() => { const b = document.getElementById('minidaw').getBoundingClientRect(), f = document.querySelector('#minidaw footer').getBoundingClientRect(); return { footerBottom: Math.round(f.bottom), boxBottom: Math.round(b.bottom) }; }""")
        ok_md = md['scrollbarPx'] > 0 and abs(end_md['footerBottom'] - end_md['boxBottom']) <= 2 and abs(md['boxTop'] - md['barBottom']) <= 1 and md['pageScroll'] == 0 and nav['scrolled'] > 0 and nav['active'] == ['md-build'] and nav['pageScroll'] == 0
        page.goto(BASE + '/index.html#miniwin', wait_until='load')
        page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
        fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
        frame_box = page.locator('#miniwinFrame').bounding_box()
        mw = fr.evaluate("""() => { const hdr = document.querySelector('header.top'), box = document.querySelector('.page-scroll');
          const hb = hdr.getBoundingClientRect(), bx = box.getBoundingClientRect();
          return { headerBottom: Math.round(hb.bottom), boxTop: Math.round(bx.top), scrollbarPx: box.offsetWidth - box.clientWidth, framePageScroll: Math.round(window.scrollY), boxScroll: Math.round(box.scrollTop) }; }""")
        page.screenshot(path=os.path.join(OUT, f'scroll_miniwin_{look}.png'))
        fr.evaluate("document.querySelector('.nav a[href=\"#build\"]').click()"); page.wait_for_timeout(1200)
        nv = fr.evaluate("""() => ({ scrolled: Math.round(document.querySelector('.page-scroll').scrollTop), active: [...document.querySelectorAll('.nav a.active')].map(a => a.getAttribute('href')) })""")
        top_root_mw = frame_box['y'] + mw['boxTop']; bar2_root = frame_box['y'] + mw['headerBottom']
        fr.evaluate("(() => { const b = document.querySelector('.page-scroll'); b.scrollTop = b.scrollHeight; })()"); page.wait_for_timeout(300)
        end_mw = fr.evaluate("""() => { const b = document.querySelector('.page-scroll').getBoundingClientRect(), f = document.querySelector('.page-scroll footer').getBoundingClientRect(); return { footerBottom: Math.round(f.bottom), boxBottom: Math.round(b.bottom) }; }""")
        ok_mw = mw['scrollbarPx'] > 0 and abs(end_mw['footerBottom'] - end_mw['boxBottom']) <= 2 and abs(mw['boxTop'] - mw['headerBottom']) <= 1 and mw['framePageScroll'] == 0 and nv['scrolled'] > 0 and nv['active'] == ['#build']
        failed += (not ok_md) + (not ok_mw)
        print(f"== {look}")
        print(f"   MiniDAW: second bar ends at y={md['barBottom']}, content box starts at y={md['boxTop']}, scrollbar {md['scrollbarPx']}px, page scroll {md['pageScroll']} -> {'OK' if ok_md else 'FAIL'}")
        print(f"            nav jump: scrolled {nav['scrolled']}px, active {nav['active']}; at the end the footer ends at y={end_md['footerBottom']}, the box at y={end_md['boxBottom']}")
        print(f"   MiniWin: second bar ends at y={mw['headerBottom']} (in frame), content box starts at y={mw['boxTop']}, scrollbar {mw['scrollbarPx']}px, frame page scroll {mw['framePageScroll']} -> {'OK' if ok_mw else 'FAIL'}")
        print(f"            nav jump: scrolled {nv['scrolled']}px, active {nv['active']}; at the end the footer ends at y={end_mw['footerBottom']}, the box at y={end_mw['boxBottom']}")
        page.screenshot(path=os.path.join(OUT, f'scroll_miniwin_{look}_root.png'))
        ctx.close()
    b.close()
print('failed checks:', failed)
sys.exit(1 if failed else 0)
