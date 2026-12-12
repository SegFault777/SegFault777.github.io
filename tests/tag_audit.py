import json, sys
from playwright.sync_api import sync_playwright
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
def _out(name):
    return os.path.join(OUT, name)
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')

PROPS = ['color','background-color','font-family','font-size','font-weight','line-height','letter-spacing','text-shadow','margin-top','margin-bottom','padding-top','padding-bottom','text-transform','text-decoration-line','text-align','opacity']
TAGS = ['h1','h2','h3','p','a','button','strong','span','li','footer','small','code']
COLLECT = r"""
(args) => {
  const scope = document.querySelector(args.scope); const out = {};
  for (const t of args.tags) {
    const el = [...scope.querySelectorAll(t)].find(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!el) continue; const cs = getComputedStyle(el), o = {};
    for (const p of args.props) o[p] = cs.getPropertyValue(p);
    out[t] = o;
  }
  return out;
}
"""
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    md = {'hero': page.evaluate(COLLECT, {'scope': '#md-home', 'tags': TAGS, 'props': PROPS}),
          'section': page.evaluate(COLLECT, {'scope': '#md-project', 'tags': TAGS, 'props': PROPS}),
          'footer': page.evaluate(COLLECT, {'scope': '#minidaw footer', 'tags': TAGS, 'props': PROPS})}
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    mw = {'hero': fr.evaluate(COLLECT, {'scope': '#home', 'tags': TAGS, 'props': PROPS}),
          'section': fr.evaluate(COLLECT, {'scope': '#about', 'tags': TAGS, 'props': PROPS}),
          'footer': fr.evaluate(COLLECT, {'scope': 'footer', 'tags': TAGS, 'props': PROPS})}
    b.close()
n = 0
for scope in ('hero', 'section', 'footer'):
    for t in TAGS:
        a, c = md[scope].get(t), mw[scope].get(t)
        if not a or not c: continue
        d = [(p, a[p], c[p]) for p in PROPS if a[p] != c[p]]
        if d:
            n += 1; print(f'{scope} <{t}>:', '; '.join(f'{p} {x!r} | {y!r}' for p, x, y in d))
print('tag groups with differences:', n)
