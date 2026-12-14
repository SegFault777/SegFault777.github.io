#!/usr/bin/env python3
"""Home page views, the lazily loaded Utility tools and the language texts (Chromium).

For every view: it opens, its body class is set, its section is visible and has text. Korean: the Utility page and a
tool are translated. F1 in OldRetro mode gives no error. Then the bytes of JavaScript that a cold load of the home
page requests (the MiniWin frame included), so the start-up cost can be followed from one change to the next.

    python3 tests/views_load.py http://127.0.0.1:8000
"""
import json, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else 'http://127.0.0.1:8000'
VIEWS = [('home', 'home'), ('minidaw', 'minidaw'), ('themetest', 'themeTest'), ('utility', 'utility'),
         ('githubrandom', 'githubRandom'), ('githubinspector', 'githubInspector'), ('hexviewer', 'hexViewer'),
         ('baseconverter', 'baseConverter'), ('themeplayground', 'themePlayground'), ('minitranslator', 'miniTranslator'),
         ('miniai', 'miniAi'), ('miniwin', 'miniwinView')]
INIT = "try{localStorage.setItem('miniwin-language','%s');localStorage.setItem('miniwin-reduce-motion','1');localStorage.setItem('miniwin-style','%s');}catch(e){}"
failed = []

def collect(pg, errs):
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:160]))
    pg.on('console', lambda m: errs.append('console: ' + m.text[:160])
          if m.type == 'error' and 'Failed to load resource' not in m.text else None)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.add_init_script(INIT % ('en', 'modern-glass'))
    for name, sec in VIEWS:
        pg = ctx.new_page(); errs = []; collect(pg, errs)
        pg.goto(BASE + '/index.html#' + name, wait_until='load'); pg.wait_for_timeout(1400)
        r = pg.evaluate("""([name, sec]) => { const el = document.getElementById(sec); const cls = document.body.className;
            return { bodyOk: name === 'home' ? !/-open\\b/.test(cls) : cls.split(/\\s+/).indexOf(name + '-open') >= 0,
                     visible: !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none',
                     text: el ? (el.innerText || '').trim().length : -1 }; }""", [name, sec])
        # the MiniWin view draws its text in the frame, so its text length is not checked
        ok = r['bodyOk'] and r['visible'] and (r['text'] > 0 or name == 'miniwin') and not errs
        print(('OK   ' if ok else 'FAIL ') + name.ljust(16) + str(r) + ('' if not errs else '  errors: ' + errs[0]))
        if not ok: failed.append(name)
        pg.close()
    ctx.close()

    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.add_init_script(INIT % ('ko', 'modern-glass'))
    pg = ctx.new_page(); errs = []; collect(pg, errs)
    pg.goto(BASE + '/index.html#utility', wait_until='load'); pg.wait_for_timeout(1400)
    ph = pg.evaluate("(document.getElementById('utSearch') || {}).placeholder || ''")
    if '예' not in ph: failed.append('ko utility'); print('FAIL Korean Utility placeholder:', ph)
    pg.goto(BASE + '/index.html#githubinspector', wait_until='load'); pg.wait_for_timeout(1400)
    if not pg.evaluate("!!document.querySelector('#githubInspector [data-tt]') && document.querySelector('#githubInspector [data-tt]').textContent.trim().length > 0"):
        failed.append('ko tool'); print('FAIL Korean tool labels missing')
    else:
        print('OK   Korean: Utility placeholder and a tool translated')
    if errs: failed.append('ko errors'); print('FAIL Korean errors:', errs[:2])
    pg.close(); ctx.close()

    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.add_init_script(INIT % ('en', 'retro'))
    pg = ctx.new_page(); errs = []; collect(pg, errs)
    pg.goto(BASE + '/index.html', wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("document.body.classList.add('oldretro-mode'); Site.oldretroHome.sync()"); pg.wait_for_timeout(300)
    pg.keyboard.press('F1'); pg.wait_for_timeout(400)
    if errs: failed.append('F1'); print('FAIL F1 in OldRetro mode:', errs[:2])
    else: print('OK   F1 in OldRetro mode: no error')
    pg.close(); ctx.close()

    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.add_init_script(INIT % ('ko', 'modern-glass'))
    pg = ctx.new_page(); sizes = {}
    def done(r):
        if r.resource_type == 'script':
            sizes[r.url.split('//')[-1].split('/', 1)[-1].split('?')[0]] = (r.sizes() or {}).get('responseBodySize', 0)
    pg.on('requestfinished', done)
    pg.goto(BASE + '/index.html', wait_until='load'); pg.wait_for_timeout(2500)
    total = sum(sizes.values())
    print('JS on a cold home load: %d files, %d bytes (largest: %s)' % (len(sizes), total,
          ', '.join('%s %d' % kv for kv in sorted(sizes.items(), key=lambda kv: -kv[1])[:5])))
    pg.close(); ctx.close(); b.close()

print('failed checks:', len(failed), failed if failed else '')
sys.exit(1 if failed else 0)
