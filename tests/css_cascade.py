#!/usr/bin/env python3
"""Computed styles of every element, for every look, before and after a CSS change (Chromium).

A CSS change can move colours, borders and sizes in a look it was not meant for. This records, for each look
(menu order) and for two pages (the MiniWin page and the MiniDAW view), a hash of about 80 computed properties of
every element. Take a snapshot before and after the change, then compare: a difference is a change of what is shown.

    python3 tests/css_cascade.py snapshot http://127.0.0.1:8000 before.json            # all looks (about 2 minutes)
    python3 tests/css_cascade.py snapshot http://127.0.0.1:8000 after.json 8 18       # looks 8 to 17 only
    python3 tests/css_cascade.py compare before.json after.json                       # counts per look and page

Snapshot in pieces when a run is long (a shell call stops after 300 seconds): keep the same look range in both.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
LOOKS = [x['key'] for x in json.load(open(os.path.join(HERE, '..', 'miniwin', 'looks.json')))['looks']]
PAGES = {'miniwin': '/miniwin/index.html', 'minidaw': '/index.html#minidaw'}
PROPS = ['display', 'position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'margin-top', 'margin-right',
         'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
         'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style',
         'border-right-style', 'border-bottom-style', 'border-left-style', 'border-top-color', 'border-right-color',
         'border-bottom-color', 'border-left-color', 'border-top-left-radius', 'border-top-right-radius',
         'border-bottom-left-radius', 'border-bottom-right-radius', 'box-shadow', 'background-color',
         'background-image', 'background-position', 'background-size', 'background-repeat', 'color', 'font-family',
         'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-shadow',
         'text-decoration-line', 'text-transform', 'text-align', 'opacity', 'filter', 'transform', 'z-index',
         'overflow-x', 'overflow-y', 'visibility', 'cursor', 'outline-style', 'outline-color', 'outline-width',
         'outline-offset', 'backdrop-filter', 'mix-blend-mode', 'white-space', 'gap']
JS = """(props) => {
  const h = (s) => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x.toString(16); };
  const path = (el) => { const parts = []; while (el && el.nodeType === 1) { let i = 1, s = el; while ((s = s.previousElementSibling)) if (s.tagName === el.tagName) i++;
    parts.unshift(el.tagName.toLowerCase() + '[' + i + ']'); el = el.parentElement; } return parts.join('>'); };
  const out = {};
  document.querySelectorAll('body *').forEach((el) => { const cs = getComputedStyle(el);
    out[path(el)] = h(props.map((p) => cs.getPropertyValue(p)).join('|')); });
  return out; }"""

def snapshot(base, out, a=0, b=None):
    res = {}
    with sync_playwright() as p:
        br = p.chromium.launch()
        for look in LOOKS[a:b]:
            ctx = br.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
            ctx.add_init_script("try{localStorage.setItem('miniwin-language','en');localStorage.setItem('miniwin-reduce-motion','1');"
                                "localStorage.setItem('miniwin-style','%s');}catch(e){}" % look)
            for name, route in PAGES.items():
                pg = ctx.new_page(); pg.goto(base.rstrip('/') + route, wait_until='load'); pg.wait_for_timeout(1300)
                res[look + '|' + name] = pg.evaluate(JS, PROPS)
                pg.close()
            ctx.close()
        br.close()
    json.dump(res, open(out, 'w'))
    print('snapshot of %d looks x %d pages written to %s' % (len(LOOKS[a:b]), len(PAGES), out))

def compare(before, after):
    x, y = json.load(open(before)), json.load(open(after))
    total, changed = 0, 0
    for key in sorted(x):
        if key not in y:
            print('missing in after:', key); continue
        diff = sum(1 for p in x[key] if y[key].get(p) != x[key][p]) + sum(1 for p in y[key] if p not in x[key])
        total += diff
        if diff:
            changed += 1
            print('  %-34s %6d elements differ' % (key, diff))
    print('%d look/page pairs compared, %d with differences, %d elements in total' % (len(x), changed, total))
    return total

if __name__ == '__main__':
    if len(sys.argv) >= 4 and sys.argv[1] == 'snapshot':
        snapshot(sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 0,
                 int(sys.argv[5]) if len(sys.argv) > 5 else None)
    elif len(sys.argv) == 4 and sys.argv[1] == 'compare':
        sys.exit(1 if compare(sys.argv[2], sys.argv[3]) else 0)
    else:
        print(__doc__); sys.exit(2)
