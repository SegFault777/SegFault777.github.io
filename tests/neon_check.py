import sys, json
import os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import snap
snap.BASE = sys.argv[1].rstrip('/')
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, page, errors = snap.new_page(b, 'neon-test', '0')
    st = snap.state(page)
    bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
    snap.open_settings(page)
    opts = snap.layout_options(page)
    sel_ok = [o for o in opts if o[1] == 'neon-test']
    guide = snap.guide_snapshot(page)
    picks = dict(guide['picks'])
    detail_txt = guide['details'].get('neon-test')
    ctx.close()
    ctx2, page2, errors2 = snap.new_page(b, 'retro', '1')
    snap.open_settings(page2)
    snap.bios_open(page2)
    bios = [x for x in (snap.bios_options(page2) or []) if x[0] == 'neon-test']
    snap.bios_pick(page2, 'neon-test')
    st2 = snap.state(page2)
    ctx2.close()
    b.close()
print(json.dumps({
    'body_classes_have_neon': 'neon-test-mode' in st['body'],
    'header_label': st['labels'],
    'background': bg,
    'menu_entry': sel_ok,
    'guide_button_text': picks.get('neon-test'),
    'guide_detail_first_line': (detail_txt or '').split('\n')[0],
    'bios_item': bios,
    'after_bios_pick_body_has_neon': 'neon-test-mode' in st2['body'],
    'after_bios_label': st2['labels'],
    'errors': errors + errors2,
}, ensure_ascii=False, indent=1))
