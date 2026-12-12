import sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1]; OUT = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1100, 'height': 900})
    ctx.add_init_script("try{localStorage.setItem('miniwin-language','en');localStorage.setItem('miniwin-reduce-motion','1');localStorage.setItem('miniwin-style','aero');}catch(e){}")
    page = ctx.new_page()
    page.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    page.goto(BASE + '/index.html#minidaw', wait_until='load'); page.wait_for_timeout(2500)
    page.evaluate("document.querySelectorAll('#minidaw section')[0].scrollIntoView()"); page.wait_for_timeout(600)
    page.screenshot(path=OUT + '_minidaw_sec1.png')
    page.goto(BASE + '/index.html#miniwin', wait_until='load'); page.wait_for_timeout(2500)
    frame = page.frames[1]
    frame.evaluate("document.querySelector('#about').scrollIntoView()"); page.wait_for_timeout(600)
    page.locator('#miniwinFrame').screenshot(path=OUT + '_miniwin_about.png')
    b.close()
print('ok')
