import json
from playwright.sync_api import sync_playwright
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
def _out(name):
    return os.path.join(OUT, name)
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')

INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
PROBE = r"""
(scope) => {
  const root = scope === 'frame' ? document.querySelector('header.top') : document.querySelector('#minidaw .md-bar');
  const pick = (sel) => { const el = root.querySelector(sel) || (sel === 'root' ? root : null); if (!el) return null;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return { x: Math.round(r.x), y: Math.round(r.y - root.getBoundingClientRect().y), w: Math.round(r.width), h: Math.round(r.height),
      fs: s.fontSize, fw: s.fontWeight, ls: s.letterSpacing, pad: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].join(' '),
      mar: [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].join(' '), color: s.color, bg: s.backgroundColor, bd: s.borderTopWidth + ' ' + s.borderTopColor,
      radius: s.borderRadius, shadow: s.boxShadow.slice(0, 60), display: s.display, ai: s.alignItems, jc: s.justifyContent, ov: s.overflowX }; };
  return { bar: { x: Math.round(root.getBoundingClientRect().x), w: Math.round(root.getBoundingClientRect().width), h: Math.round(root.getBoundingClientRect().height), bg: getComputedStyle(root).backgroundImage.slice(0, 50), shadow: getComputedStyle(root).boxShadow.slice(0, 50) },
    topbar: pick('.topbar'), logo: pick('.logo'), nav: pick('nav'), firstLink: pick('nav a'), activeLink: pick('nav a.active') || pick('nav a[aria-current]') };
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    md = page.evaluate(PROBE, 'root')
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    mw = fr.evaluate(PROBE, 'frame')
    b.close()
for part in ('bar', 'topbar', 'logo', 'nav', 'firstLink', 'activeLink'):
    print(part)
    print('   MiniDAW', json.dumps(md[part], ensure_ascii=False))
    print('   MiniWin', json.dumps(mw[part], ensure_ascii=False))
