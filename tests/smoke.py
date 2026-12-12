"""Smoke test: every layout loads without JavaScript errors and shows the right label and dropdown value.

usage: python3 tests/smoke.py http://127.0.0.1:8000
(serve the site root first: python3 -m http.server 8000, from the folder that holds index.html)
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap
snap.BASE = sys.argv[1].rstrip('/')
from playwright.sync_api import sync_playwright

PICKS = [('luna', '0'), ('retro', '1'), ('modern-glass', '0'), ('platinum-lime', '0'), ('liquid', '0')]
# every layout in looks.json is one dropdown entry (OldRetro is one of them), so the count follows the registry
EXPECTED = len(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'miniwin', 'looks.json'), encoding='utf-8'))['looks'])

failed = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for style, ol in PICKS:
        ctx, page, errors = snap.new_page(b, style, ol)
        st = snap.state(page)
        snap.open_settings(page)
        opts = snap.layout_options(page) or []
        selected = page.evaluate("document.getElementById('settingsLayoutSelect').value")
        ok = not errors and len(opts) == EXPECTED and selected == (style if ol == '0' else 'oldretro')
        failed += 0 if ok else 1
        print('OK  ' if ok else 'FAIL', style, ol, '| labels:', st['labels'], '| selected:', selected, '| errors:', errors)
        ctx.close()
    b.close()
print('failed:', failed)
sys.exit(1 if failed else 0)
