"""The settings window in the MiniDAW view and in the MiniWin view must be the same: same position, same size, and
its title bar below the second bar (not covered by it).

usage: python3 tests/settings_layout.py http://127.0.0.1:8000 [width height]     (default 903 x 961, your window size)
"""
import os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
BASE = sys.argv[1].rstrip('/')
VW, VH = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (903, 961)
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
PANEL = r"""
() => { const p = document.querySelector('#settingsOverlay .settings-panel'); if (!p) return null;
  const r = p.getBoundingClientRect(), t = p.querySelector('.settings-head').getBoundingClientRect();
  return { x: Math.round(r.x), y: r.y, w: Math.round(r.width), h: Math.round(r.height), titleH: Math.round(t.height), titleTop: t.top }; }
"""
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    # MiniWin view: the window opens inside the frame
    ctx = b.new_context(viewport={'width': VW, 'height': VH}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#miniwin', wait_until='load'); page.wait_for_timeout(1500)
    page.frames[1].wait_for_function("!document.documentElement.classList.contains('look-pending')")
    page.evaluate("document.getElementById('settingsGear').click()"); page.wait_for_timeout(800)
    fr = page.frames[1]
    mw = fr.evaluate(PANEL)
    frame_top = page.evaluate("document.getElementById('miniwinFrame').getBoundingClientRect().top")
    bar2_bottom = fr.evaluate("document.querySelector('header.top').getBoundingClientRect().bottom")
    mw_root_top = frame_top + mw['y']
    page.screenshot(path=os.path.join(OUT, 'settings_miniwin.png'))
    ctx.close()
    # MiniDAW view: the window floats over the page in the settings layer
    ctx = b.new_context(viewport={'width': VW, 'height': VH}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load'); page.wait_for_timeout(1200)
    page.evaluate("document.getElementById('settingsGear').click()"); page.wait_for_timeout(1200)
    md = page.frames[1].evaluate(PANEL)
    md_bar_bottom = page.evaluate("document.querySelector('.md-bar').getBoundingClientRect().bottom")
    layer_top = page.evaluate("document.getElementById('miniwinFrame').getBoundingClientRect().top")
    md_root_top = layer_top + md['y'] if md else None
    page.screenshot(path=os.path.join(OUT, 'settings_minidaw.png'))
    ctx.close(); b.close()
print(f'viewport {VW} x {VH}')
print(f"  MiniWin view : window {mw['w']} x {mw['h']} at y={mw_root_top}, title bar {mw['titleH']}px, second bar ends at y={bar2_bottom + frame_top:.0f}")
print(f"  MiniDAW view : window {md['w']} x {md['h']} at y={md_root_top}, title bar {md['titleH']}px, second bar ends at y={md_bar_bottom:.0f}")
ok = (mw['w'], mw['h'], round(mw_root_top)) == (md['w'], md['h'], round(md_root_top)) and md['titleH'] == mw['titleH'] and md_root_top >= md_bar_bottom
print('same window in both views and below the second bar:', 'OK' if ok else 'FAIL')
sys.exit(0 if ok else 1)
