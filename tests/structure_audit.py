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
SIG = r"""
() => {
  const secs = [...document.querySelectorAll(SCOPE)].filter(s => s.getBoundingClientRect().height > 0);
  return secs.map(s => {
    const parts = new Set();
    for (const el of s.querySelectorAll('*')) {
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      const t = el.tagName.toLowerCase();
      if (['script','style','svg','path','g','use','br'].includes(t)) continue;
      const cls = [...el.classList].filter(c => !/^(reveal|is-visible|delay-\d|modern-reveal|reduce-motion|char)/.test(c));
      if (['h1','h2','h3','h4','p','ul','ol','li','table','pre','code','img','details','summary','button','a','hr','figure','footer','nav','form','input','select','dl','dt','dd','blockquote','video','canvas','iframe'].includes(t))
        parts.add(t + (cls.length ? '.' + cls.join('.') : ''));
      else if (cls.length) parts.add('.' + cls.join('.'));
    }
    const id = s.id || '', h = s.querySelector('h1,h2,h3');
    return { id, heading: h ? h.textContent.trim().slice(0, 36) : '', height: Math.round(s.getBoundingClientRect().height), parts: [...parts].sort() };
  });
}
"""
def run(page, scope):
    return page.evaluate(SIG.replace('SCOPE', json.dumps(scope)))
with sync_playwright() as p:
    b = p.chromium.launch(ignore_default_args=['--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': 1845, 'height': 960}); ctx.add_init_script(INIT)
    page = ctx.new_page(); page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1200)
    md = run(page, '#minidaw section, #minidaw footer')
    md_footer = page.evaluate("(() => { const f = document.querySelector('#minidaw footer'); return f ? f.outerHTML.slice(0, 160) : null; })()")
    page.goto(BASE + '/index.html#miniwin', wait_until='load')
    page.wait_for_function("!document.documentElement.classList.contains('look-pending')"); page.wait_for_timeout(1500)
    fr = page.frames[1]; fr.wait_for_function("!document.documentElement.classList.contains('look-pending')")
    mw = run(fr, 'main > section, body > section, section, footer')
    json.dump({'md': md, 'mw': mw, 'md_footer': md_footer}, open(_out('structure.json'), 'w'), ensure_ascii=False, indent=1)
    b.close()
print('MiniDAW sections:'); [print(' ', s['id'] or '-', '|', s['heading'], '| h', s['height']) for s in md]
print('MiniWin sections:'); [print(' ', s['id'] or '-', '|', s['heading'], '| h', s['height']) for s in mw]
print('MiniDAW footer:', md_footer)
