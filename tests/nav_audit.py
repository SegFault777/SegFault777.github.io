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
JS = r"""
(args) => {
  const el = document.querySelector(args.sel); if (!el) return null;
  const hits = [];
  const walk = (rules, media) => { for (const r of rules) {
    if (r.cssRules && !r.selectorText) { walk(r.cssRules, (r.media ? r.media.mediaText : media) || media); continue; }
    if (r.cssRules && r.conditionText !== undefined) { walk(r.cssRules, r.conditionText); continue; }
    if (!r.selectorText) continue;
    let m = false; try { m = el.matches(r.selectorText); } catch (e) {}
    if (!m) continue;
    const ox = r.style.getPropertyValue('overflow-x'), o = r.style.getPropertyValue('overflow');
    if (!ox && !o) continue;
    let media_ok = true; if (media) { try { media_ok = window.matchMedia(media).matches; } catch (e) {} }
    hits.push({ sel: r.selectorText.slice(0, 110), media: media || '', mediaMatches: media_ok, overflow: (o || '') + ' / x:' + ox });
  } };
  for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch (e) { continue; } walk(rules, null); }
  return { computed: getComputedStyle(el).overflowX, hits: hits.filter(h => h.mediaMatches) };
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    print('MiniDAW nav:', json.dumps(page.evaluate(JS, {'sel': '#minidaw .md-bar nav'}), ensure_ascii=False, indent=1))
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    print('MiniWin nav:', json.dumps(fr.evaluate(JS, {'sel': 'header.top nav'}), ensure_ascii=False, indent=1))
    b.close()
