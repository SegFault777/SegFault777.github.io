import json, sys
from playwright.sync_api import sync_playwright
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
os.makedirs(OUT, exist_ok=True)
def _out(name):
    return os.path.join(OUT, name)
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000').rstrip('/')

RULES_JS = r"""
() => {
  const out = [];
  const docEl = document.documentElement, body = document.body;
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
    const walk = (list) => { for (const r of list) {
      if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
      if (!r.selectorText || !/scrollbar/.test(r.selectorText)) continue;
      const parts = r.selectorText.split(',').map(x => x.trim());
      const hits = parts.filter(sel => {
        const base = sel.split('::')[0].trim() || '*';
        try { return docEl.matches(base) || (body && body.matches(base)) || base === '*'; } catch (e) { return false; }
      });
      if (hits.length) out.push({ sel: hits.join(' , ').slice(0, 160), css: r.style.cssText.slice(0, 160) });
    } };
    walk(rules);
  }
  const cs = getComputedStyle(docEl);
  return { html: docEl.className, body: body.className,
    scrollbarWidthProp: cs.scrollbarWidth, scrollbarColorProp: cs.scrollbarColor,
    scrollbarPx: window.innerWidth - docEl.clientWidth, matchingRules: out };
}
"""
INIT = "try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','luna');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}"
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}, device_scale_factor=2)
    ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    res['minidaw_root'] = page.evaluate(RULES_JS)
    page.screenshot(path=_out('sb_minidaw.png'), clip={'x': 1800, 'y': 0, 'width': 45, 'height': 300})
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]
    fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    res['miniwin_frame'] = fr.evaluate(RULES_JS)
    fb = page.locator('#miniwinFrame').bounding_box()
    page.screenshot(path=_out('sb_miniwin.png'), clip={'x': fb['x'] + fb['width'] - 45, 'y': fb['y'], 'width': 45, 'height': 300})
    b.close()
print(json.dumps({k: {kk: vv for kk, vv in v.items() if kk != 'matchingRules'} for k, v in res.items()}, ensure_ascii=False, indent=1))
