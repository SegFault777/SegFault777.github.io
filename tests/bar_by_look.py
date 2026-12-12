"""The MiniDAW sub-bar against MiniWin's header, for every layout.

For each layout, the bar's background, border, shadow, height, logo and links are read on the MiniDAW page and on the
MiniWin page (in its frame). A layout where they differ is listed with the properties that differ.

usage: python3 tests/bar_by_look.py http://127.0.0.1:8000 [layout ...]
"""
import json, os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
BASE = sys.argv[1].rstrip('/')
LOOKS = sys.argv[2:] or ['retro', 'luna', 'royale', 'zune', 'aqua', 'brushed', 'platinum-lavender', 'platinum-lime', 'platinum-magenta',
         'system6', 'nextstep', 'os2', 'beos', 'modern', 'modern-aqua', 'modern-aqua-yosemite', 'material', 'plastik', 'modern-glass',
         'aero', 'breeze', 'flat', 'flatmetro', 'fluent', 'adwaita', 'mica', 'oxygen', 'sequoia', 'liquid']
BAR = r"""
(scope) => {
  const bar = scope === 'frame' ? document.querySelector('header.top') : document.querySelector('.md-bar');
  if (!bar) return null;
  const br = bar.getBoundingClientRect(), s = getComputedStyle(bar);
  const link = bar.querySelector('nav a.active, nav a[aria-current], nav a') , first = bar.querySelector('nav a');
  const lk = (el) => { if (!el) return null; const c = getComputedStyle(el), r = el.getBoundingClientRect();
    return { fs: c.fontSize, fw: c.fontWeight, color: c.color, bg: c.backgroundColor, bd: c.borderTopWidth + ' ' + c.borderTopColor,
             radius: c.borderRadius, shadow: c.boxShadow.slice(0, 40), h: Math.round(r.height), font: c.fontFamily.split(',')[0] }; };
  const logo = bar.querySelector('.logo'), lr = logo ? logo.getBoundingClientRect() : null, ls = logo ? getComputedStyle(logo) : null;
  return {
    bar: { h: Math.round(br.height), bg: s.backgroundImage.slice(0, 60) + ' | ' + s.backgroundColor, bd: s.borderBottomWidth + ' ' + s.borderBottomColor,
           shadow: s.boxShadow.slice(0, 50), font: s.fontFamily.split(',')[0], color: s.color },
    logo: logo ? { h: Math.round(lr.height), fs: ls.fontSize, fw: ls.fontWeight, color: ls.color, font: ls.fontFamily.split(',')[0] } : null,
    firstLink: lk(first), activeLink: lk(bar.querySelector('nav a.active')) };
}
"""
def diffs(a, b, prefix=''):
    out = []
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            out += diffs(a.get(k), b.get(k), prefix + k + '.')
    elif a != b:
        out.append((prefix.rstrip('.'), a, b))
    return out
results = {}
with sync_playwright() as p:
    browser = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    for look in LOOKS:
        ctx = browser.new_context(viewport={'width': 1845, 'height': 960})
        ctx.add_init_script("try{localStorage.setItem('miniwin-language','ko');localStorage.setItem('miniwin-style','%s');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}" % look)
        page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        page.goto(BASE + '/index.html#minidaw', wait_until='load')
        page.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000); page.wait_for_timeout(900)
        md = page.evaluate(BAR, 'root')
        page.goto(BASE + '/index.html#miniwin', wait_until='load')
        page.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000); page.wait_for_timeout(1100)
        fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
        mw = fr.evaluate(BAR, 'frame')
        d = diffs(md, mw)
        results[look] = {'same': not d, 'diffs': d, 'minidaw': md, 'miniwin': mw}
        print(f"{look:22s} {'same' if not d else 'DIFF ' + str(len(d)) + ' props'}", flush=True)
        ctx.close()
    browser.close()
json.dump(results, open(os.path.join(OUT, 'bar_by_look.json'), 'w'), ensure_ascii=False, indent=1)
bad = [k for k, v in results.items() if not v['same']]
print('layouts whose bar differs:', bad)
