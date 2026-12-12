import json, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1]
JS = r"""
(sel) => {
  const els = [...document.querySelectorAll(sel)].slice(0, 3);
  return els.map(el => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { tag: el.tagName, cls: el.className, text: (el.textContent||'').trim().slice(0,40),
      font: cs.fontFamily.slice(0,60), size: cs.fontSize, lh: cs.lineHeight, ls: cs.letterSpacing,
      weight: cs.fontWeight, color: cs.color, mt: cs.marginTop, mb: cs.marginBottom,
      pl: cs.paddingLeft, maxw: cs.maxWidth, w: Math.round(r.width), ws: cs.whiteSpace, ta: cs.textAlign, ti: cs.textIndent };
  });
}
"""
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 860})
    ctx.add_init_script("try{localStorage.setItem('miniwin-language','en');localStorage.setItem('miniwin-reduce-motion','1');localStorage.setItem('miniwin-style','aero');}catch(e){}")
    page = ctx.new_page()
    page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_timeout(1500)
    print('--- MiniDAW (root page) ---')
    for sel in ['#minidaw h1', '#minidaw .hero p', '#minidaw h2', '#minidaw section p', '#minidaw li', '#minidaw .tag']:
        for row in page.evaluate(JS, sel)[:1]:
            print(sel, json.dumps(row, ensure_ascii=False))
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_timeout(2500)
    fr = page.frame_locator('#miniwinFrame')
    frame = page.frames[1] if len(page.frames) > 1 else None
    print('--- MiniWin (inside iframe) ---')
    if frame:
        for sel in ['h1', '.hero p', 'h2', 'section p', 'li', '.eyebrow', '.tag']:
            rows = frame.evaluate(JS, sel)
            if rows: print(sel, json.dumps(rows[0], ensure_ascii=False))
    b.close()
