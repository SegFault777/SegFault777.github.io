import json, collections
from playwright.sync_api import sync_playwright
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
def _out(name):
    return os.path.join(OUT, name)
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')

INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
PROPS = ['background-color','border-top-color','border-top-width','border-radius','box-shadow','padding-top','padding-left','margin-bottom','font-size','font-weight','line-height','height']
JS0 = r"""
(sel) => {
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); if (r.width === 0) continue;
    const cs = getComputedStyle(el), o = { tag: el.tagName.toLowerCase(), cls: [...el.classList].filter(c => !/^(reveal|is-visible|delay-|modern-reveal|reduce-motion)/.test(c)).join('.') };
    for (const p of PROPS) o[p] = cs.getPropertyValue(p);
    out.push(o);
  }
  return out;
}
"""
JS = JS0.replace("PROPS", json.dumps(PROPS))

def sig(rows):
    c = collections.Counter(json.dumps({k: v for k, v in r.items() if k not in ('tag',)}, sort_keys=True) for r in rows)
    return [(json.loads(k), n) for k, n in c.most_common()]
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}, device_scale_factor=2); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    md = {s: page.evaluate(JS, f'#minidaw {s}') for s in ('.panel', '.panel-head', '.panel-body')}
    page.locator('#minidaw .panel').first.scroll_into_view_if_needed(); page.wait_for_timeout(400)
    page.locator('#minidaw .panel').first.screenshot(path=_out('md_panel.png'))
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    mw = {s: fr.evaluate(JS, s) for s in ('.panel', '.panel-head', '.panel-body')}
    fr.locator('.panel').first.scroll_into_view_if_needed(); page.wait_for_timeout(400)
    fr.locator('.panel').first.screenshot(path=_out('mw_panel.png'))
    b.close()
for s in ('.panel', '.panel-head', '.panel-body'):
    print(f'== {s}: MiniDAW {len(md[s])} elements, MiniWin {len(mw[s])} elements')
    print('   MiniDAW signatures:'); [print('     x%d' % n, {k: v for k, v in d.items() if k in PROPS[:6] or k in ('cls',)}) for d, n in sig(md[s])[:4]]
    print('   MiniWin signatures:'); [print('     x%d' % n, {k: v for k, v in d.items() if k in PROPS[:6] or k in ('cls',)}) for d, n in sig(mw[s])[:4]]
