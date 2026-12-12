import sys, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1]
import os
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'textcmp.json')
os.makedirs(os.path.dirname(OUT), exist_ok=True)
PROBE = r"""
(sec) => {
  const s = document.querySelector(sec);
  if (!s) return null;
  const pick = (el) => { if (!el) return null; const cs = getComputedStyle(el);
    return { fs: cs.fontSize, lh: cs.lineHeight, ls: cs.letterSpacing, fw: cs.fontWeight, ff: cs.fontFamily.split(',')[0],
             mt: cs.marginTop, mb: cs.marginBottom, pt: cs.paddingTop, pb: cs.paddingBottom }; };
  const head = s.querySelector('.head');
  return { sec: { pt: getComputedStyle(s).paddingTop, pb: getComputedStyle(s).paddingBottom },
           eyebrow: pick(s.querySelector('.eyebrow')), h2: pick(s.querySelector('h2')),
           p: pick(head ? head.querySelector('p') : s.querySelector('p')),
           headMb: head ? getComputedStyle(head).marginBottom : null };
}
"""
results = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for width in (1100, 390):
        for look in ('aero', 'retro', 'modern-glass'):
            ctx = b.new_context(viewport={'width': width, 'height': 860})
            ctx.add_init_script("try{localStorage.setItem('miniwin-language','en');localStorage.setItem('miniwin-reduce-motion','1');localStorage.setItem('miniwin-style','%s');}catch(e){}" % look)
            page = ctx.new_page()
            page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            page.goto(BASE + '/index.html#minidaw', wait_until='load')
            page.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
            page.wait_for_timeout(600)
            md = page.evaluate(PROBE, '#md-project')
            page.goto(BASE + '/index.html#miniwin', wait_until='load')
            page.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
            page.wait_for_timeout(1200)
            fr = page.frames[1]
            fr.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
            mw = fr.evaluate(PROBE, '#about')
            results[f'{look}@{width}'] = {'minidaw': md, 'miniwin': mw}
            ctx.close()
    b.close()
json.dump(results, open(OUT, 'w'), indent=1)
bad = 0
for k, v in results.items():
    d, w = v['minidaw'], v['miniwin']
    diffs = []
    for part in ('sec', 'eyebrow', 'h2', 'p'):
        if d.get(part) != w.get(part):
            diffs.append((part, d.get(part), w.get(part)))
    if d.get('headMb') != w.get('headMb'): diffs.append(('head margin-bottom', d.get('headMb'), w.get('headMb')))
    print(k, 'OK' if not diffs else 'DIFF')
    for part, a, bb in diffs:
        bad += 1
        print('   ', part, '\n      minidaw:', a, '\n      miniwin:', bb)
print('total differing parts:', bad)
