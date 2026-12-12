"""Compare the visual styling of the MiniDAW view and the MiniWin view, element by element.

For every class name that appears in both views, the first visible element with that class is read in each view and
the styling properties are compared (layout size and position are left out: they depend on the content).
"""
import json, sys
from playwright.sync_api import sync_playwright
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
def _out(name):
    return os.path.join(OUT, name)
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')

PROPS = ['color','background-color','background-image','border-top-color','border-top-width','border-top-style','border-radius',
 'box-shadow','text-shadow','font-family','font-size','font-weight','font-style','line-height','letter-spacing','word-spacing',
 'text-transform','text-decoration-line','text-align','padding-top','padding-right','padding-bottom','padding-left',
 'margin-top','margin-bottom','margin-left','margin-right','gap','display','justify-content','align-items','flex-direction',
 'opacity','filter','backdrop-filter','cursor','white-space','overflow-x','overflow-y','transition-duration','transform',
 'outline-style','image-rendering','text-indent','border-image-source']
COLLECT = r"""
(rootSel) => {
  const root = document.querySelector(rootSel); if (!root) return null;
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const first = {};
  for (const el of root.querySelectorAll('*')) {
    if (!visible(el)) continue;
    for (const c of el.classList) if (!first[c]) first[c] = el;
  }
  const out = {};
  for (const [c, el] of Object.entries(first)) {
    const cs = getComputedStyle(el), o = { tag: el.tagName.toLowerCase() };
    for (const p of PROPS) o[p] = cs.getPropertyValue(p);
    out[c] = o;
  }
  // the document roots: the scrollbar track shows the background of these
  const de = getComputedStyle(document.documentElement), bd = getComputedStyle(document.body);
  out.__html = { 'background-color': de.backgroundColor, 'background-image': de.backgroundImage.slice(0, 80), 'color-scheme': de.colorScheme };
  out.__body = { 'background-color': bd.backgroundColor, 'background-image': bd.backgroundImage.slice(0, 80), 'color': bd.color, 'font-family': bd.fontFamily.split(',')[0] };
  return out;
}
""".replace('PROPS', json.dumps(PROPS))
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    md = page.evaluate(COLLECT, '#minidaw')
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    mw = fr.evaluate(COLLECT, 'body')
    b.close()
json.dump({'minidaw': md, 'miniwin': mw}, open(_out('style_audit.json'), 'w'), ensure_ascii=False, indent=1)
shared = sorted(k for k in md if k in mw and not k.startswith('__'))
print('shared classes:', len(shared), '| minidaw-only:', sorted(k for k in md if k not in mw and not k.startswith('__'))[:40])
print('miniwin-only:', sorted(k for k in mw if k not in md and not k.startswith('__'))[:60])
print('--- document roots ---')
for k in ('__html', '__body'):
    for prop in md[k]:
        if md[k][prop] != mw[k].get(prop):
            print(f'  {k} {prop}: MiniDAW {md[k][prop]!r} | MiniWin {mw[k][prop]!r}')
print('--- shared classes with different styling ---')
ndiff = 0
for c in shared:
    d = [(p, md[c][p], mw[c][p]) for p in PROPS + ['tag'] if md[c].get(p) != mw[c].get(p)]
    if d:
        ndiff += 1
        print(f'{c}:')
        for p, a, bb in d:
            print(f'    {p}: MiniDAW {a!r} | MiniWin {bb!r}')
print('classes with differences:', ndiff, 'of', len(shared))
