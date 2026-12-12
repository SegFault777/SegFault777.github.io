"""The settings window survives view changes, and the Home button is hidden while it is open.

Steps: open the settings on MiniDAW, then go to MiniWin, MiniDAW, Home and Theme Test (the window must stay open
everywhere), then close it (the window must go). The Home button no longer exists. The second bar of MiniDAW must be
dimmed under the settings layer, like MiniWin's bar is.

usage: python3 tests/settings_views.py http://127.0.0.1:8000 [width height]   (default 903 x 961)
"""
import os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
BASE = sys.argv[1].rstrip('/')
VW, VH = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (903, 961)
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','retro');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
STATE = r"""
() => ({
  layer: document.getElementById('miniwinView').classList.contains('settings-only'),
  homeButton: !!document.getElementById('backHome'),
  view: document.querySelector('nav.nav a.active') ? document.querySelector('nav.nav a.active').getAttribute('data-view') : null,
  viewOpen: document.getElementById('miniwinView').classList.contains('open'),
  settingsOpen: window.Site.state.settingsOpen === true,
})
"""
FRAME = r"""
() => { const ov = document.getElementById('settingsOverlay'); return { overlayOpen: !!ov && !ov.hidden,
  frameOnlySettings: document.documentElement.classList.contains('ms-settings-only') }; }
"""
failed = []
def check(name, cond, detail=''):
    print(('OK   ' if cond else 'FAIL ') + name + (f'  [{detail}]' if detail else ''))
    if not cond: failed.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': VW, 'height': VH}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load'); page.wait_for_timeout(1200)
    bar_closed = page.screenshot(path=os.path.join(OUT, 'sv_md_closed.png'))
    from PIL import Image
    import io
    closed_px = Image.open(io.BytesIO(bar_closed)).convert('RGB').getpixel((600, 80))
    page.evaluate("document.getElementById('settingsGear').click()"); page.wait_for_timeout(900)
    st = page.evaluate(STATE); fr = page.frames[1].evaluate(FRAME)
    open_px = Image.open(io.BytesIO(page.screenshot())).convert('RGB').getpixel((600, 80))
    check('MiniDAW: settings open on the layer', st['layer'] and fr['overlayOpen'], str(st))
    check('MiniDAW: there is no Home button', not st['homeButton'])
    check('MiniDAW: second bar dimmed under the layer like MiniWin', sum(open_px) < sum(closed_px) - 150, f'closed {closed_px} open {open_px}')

    steps = [('MiniWin', 'miniwin'), ('MiniDAW', 'minidaw'), ('Home', 'home'), ('Theme Test', 'themetest'), ('MiniDAW again', 'minidaw')]
    for label, view in steps:
        if view == 'home':
            page.evaluate("document.querySelector('nav.nav a[data-view=\"home\"]').click()")
        else:
            page.evaluate(f"document.querySelector('nav.nav a[data-view=\"{view}\"]').click()")
        page.wait_for_timeout(700)
        st = page.evaluate(STATE)
        fr = page.frames[1].evaluate(FRAME)
        if view == 'miniwin':
            ok = st['viewOpen'] and fr['overlayOpen'] and not fr['frameOnlySettings'] and not st['layer']
            check(f'-> {label}: settings stay open, drawn in the frame', ok, str(dict(st, **fr)))
        else:
            ok = st['layer'] and fr['overlayOpen'] and fr['frameOnlySettings']
            check(f'-> {label}: settings stay open on the layer', ok, str(dict(st, **fr)))
        check(f'-> {label}: no Home button', not st['homeButton'])
        if view in ('minidaw',) and label == 'MiniDAW':
            page.screenshot(path=os.path.join(OUT, 'sv_md_again.png'))

    # close from the frame's close button: the window goes everywhere, and the Home button returns on the views
    page.evaluate("document.querySelector('nav.nav a[data-view=\"themetest\"]').click()"); page.wait_for_timeout(500)
    page.frames[1].evaluate("document.getElementById('settingsClose').click()"); page.wait_for_timeout(700)
    st = page.evaluate(STATE); fr = page.frames[1].evaluate(FRAME)
    check('closed: layer and window gone', (not st['layer']) and (not fr['overlayOpen']), str(dict(st, **fr)))
    check('closed: settings state cleared', st['settingsOpen'] is False)
    check('closed: still no Home button on Theme Test', not st['homeButton'])
    b.close()
print('failed checks:', len(failed))
sys.exit(1 if failed else 0)
