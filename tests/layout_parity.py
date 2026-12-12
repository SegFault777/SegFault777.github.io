"""Layout parity: the MiniDAW page and the MiniWin page must put their hero and first section in the same place.

Compares, for three widths and three (look, language) pairs: the left edge and width of each text box, and the top
of each box relative to its section (so the difference in the page header above does not count).

Not compared, because the text itself differs: the width of the hero tag (it shows the page name) and the top of the
lede (the MiniWin heading wraps to two lines in both languages, the MiniDAW heading fits on one). Those are content
differences, so they are printed but never counted as layout differences.

usage: python3 tests/layout_parity.py http://127.0.0.1:8000
"""
import json, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip('/')
COMBOS = [(1845, 'luna', 'ko'), (1100, 'aero', 'en'), (390, 'retro', 'ko')]
# name: (MiniDAW selector, MiniWin selector, compare width?)
HERO = {
    'hero tag':   ('#md-home .tag', '#home .tag', False),
    'hero title': ('#md-home h1', '#home h1', True),
    'hero text':  ('#md-home p', '#home p.slogan', True),
}
SECTION = {
    'eyebrow':  ('#md-project .eyebrow', '#about .eyebrow', True),
    'heading':  ('#md-project .head h2', '#about .head h2', True),
    'lede':     ('#md-project .head p', '#about .head p', True),   # top is content-dependent, see below
}
PROBE = r"""
(sel) => { const el = document.querySelector(sel); if (!el) return null;
  const sec = el.closest('section') || el; const r = el.getBoundingClientRect(), sr = sec.getBoundingClientRect();
  return { left: Math.round(r.left), width: Math.round(r.width), top: Math.round(r.top - sr.top) }; }
"""
SECTION_TOP = r"(sel) => { const s = document.querySelector(sel); return s ? Math.round(s.getBoundingClientRect().height) : null; }"

def pair_rows(page_md, page_mw, sels):
    rows = {}
    for name, (md_sel, mw_sel, width) in sels.items():
        rows[name] = (page_md.evaluate(PROBE, md_sel), page_mw.evaluate(PROBE, mw_sel))
    return rows

bad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for width, look, lang in COMBOS:
        ctx = b.new_context(viewport={'width': width, 'height': 960})
        ctx.add_init_script("try{localStorage.setItem('miniwin-language','%s');localStorage.setItem('miniwin-style','%s');localStorage.setItem('miniwin-reduce-motion','1');}catch(e){}" % (lang, look))
        page = ctx.new_page()
        page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        # MiniDAW first (its view is hidden once the MiniWin view is shown)
        page.goto(BASE + '/index.html#minidaw', wait_until='load')
        page.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
        page.wait_for_timeout(1200)
        md_rows = {n: page.evaluate(PROBE, sel[0]) for group in (HERO, SECTION) for n, sel in group.items()}
        page.goto(BASE + '/index.html#miniwin', wait_until='load')
        page.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
        page.wait_for_timeout(1500)
        fr = page.frames[1]
        fr.wait_for_function("!document.documentElement.classList.contains('look-pending')", timeout=15000)
        mw_rows = {n: fr.evaluate(PROBE, sel[1]) for group in (HERO, SECTION) for n, sel in group.items()}
        print(f'== {width}px, {look}, {lang} ==')
        for group, sels in (('hero', HERO), ('section', SECTION)):
            rows = {n: (md_rows[n], mw_rows[n]) for n in sels}
            for name, (a, c) in rows.items():
                if a is None or c is None:
                    print(f'  ?? {name}: missing'); bad += 1; continue
                top_content = name == 'lede'
                ok = abs(a['left'] - c['left']) <= 1 and (top_content or abs(a['top'] - c['top']) <= 2) \
                    and (not sels[name][2] or abs(a['width'] - c['width']) <= 1)
                if top_content and abs(a['top'] - c['top']) > 2:
                    print(f"  note {name:12s} top differs by {a['top'] - c['top']}px (heading line count, content)")
                bad += 0 if ok else 1
                print(f"  {'OK  ' if ok else 'DIFF'} {name:12s} left {a['left']:>5} / {c['left']:>5}   width {a['width']:>4} / {c['width']:>4}   top-in-section {a['top']:>4} / {c['top']:>4}")
        ctx.close()
    b.close()
print('differing boxes:', bad)
sys.exit(1 if bad else 0)
