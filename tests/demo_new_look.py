"""End-to-end test of the README procedure 'Adding a layout'.

It copies the site to a temporary folder, adds a test look called neon-test with exactly the steps in the README
(one looks.json entry, one CSS file, one @import, one guide text, then the build), serves the copy and checks the
look in the browser: Layout menu, BIOS popup, layout guide, header label and the real background colour.

usage: python3 tests/demo_new_look.py [site_root]     (default: the folder above tests/)
Also run it with --no-guide to check that a look without a guide text still gets a button.
"""
import json, os, shutil, subprocess, sys, tempfile, time, socket

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else os.path.dirname(HERE)
NO_GUIDE = '--no-guide' in sys.argv

CSS = """/* Test look (added by tests/demo_new_look.py): a magenta desktop and green dropdown entries. */
html body.modern-mode.neon-test-mode{background:#ff00ff !important}
html body.modern-mode.neon-test-mode .sel-menu.sel-menu button.th-neon-test{color:#00ff00 !important}
"""
GUIDE = (' ,"neon-test": {\n  "n": "Neon Test",\n  "ko": {"m":"테스트용 네온 레이아웃.","f":"마젠타 바탕.","d":"테스트.","p":"새 레이아웃 추가 확인.","c":"테스트 전용."},\n'
         '  "en": {"m":"Test neon layout.","f":"Magenta desktop.","d":"Test only.","p":"Shows a new look needs no script change.","c":"Test only."}\n }\n')


def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close(); return port


def make_copy():
    tmp = tempfile.mkdtemp(prefix='neon-')
    dst = os.path.join(tmp, 'site')
    shutil.copytree(ROOT, dst, ignore=shutil.ignore_patterns('.git', 'out'))
    mw = os.path.join(dst, 'miniwin')
    # 1) register the look (one entry)
    p = os.path.join(mw, 'looks.json')
    d = json.load(open(p, encoding='utf-8'))
    d['looks'].append({'key': 'neon-test', 'label': 'Neon Test', 'side': 'modern', 'classes': ['neon-test-mode']})
    open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
    # 2) its CSS, and 3) the @import at the end of the cascade
    open(os.path.join(mw, 'css/themes/modern/57-neon-test.css'), 'w', encoding='utf-8').write(CSS)
    p = os.path.join(mw, 'css/main.css')
    s = open(p, encoding='utf-8').read()
    anchor = [l for l in s.split('\n') if 'motion/62-look-motion.css' in l][0]
    s = s.replace(anchor, anchor + '\n@import url("themes/modern/57-neon-test.css?v=1.1");', 1)
    open(p, 'w', encoding='utf-8').write(s)
    # 4) the layout guide text (optional: --no-guide skips it)
    if not NO_GUIDE:
        p = os.path.join(mw, 'js/ui/theme-help-data.js')
        g = open(p, encoding='utf-8').read()
        marker = '};\n  MW.themeGuideText'
        assert g.count(marker) == 1
        g = g.replace(marker, GUIDE.replace(' ,"neon-test"', ',\n "neon-test"', 1) + marker, 1)
        open(p, 'w', encoding='utf-8').write(g)
    # 5) build
    subprocess.run([sys.executable, 'tools/build_css_bundles.py'], cwd=mw, check=True, capture_output=True)
    return tmp, dst


def main():
    tmp, dst = make_copy()
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'],
                           cwd=dst, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.0)
        out = subprocess.run([sys.executable, os.path.join(HERE, 'neon_check.py'), f'http://127.0.0.1:{port}'],
                             capture_output=True, text=True, timeout=240)
        print(out.stdout)
        if out.returncode != 0:
            print(out.stderr)
        res = json.loads(out.stdout)
        ok = (res['body_classes_have_neon'] and res['menu_entry'] and res['bios_item']
              and res['after_bios_pick_body_has_neon'] and not res['errors']
              and res['background'] == 'rgb(255, 0, 255)'
              and (res['guide_button_text'] == 'Neon Test') and (NO_GUIDE or bool(res['guide_detail_first_line'])))
        print('RESULT:', 'PASS' if ok else 'FAIL', '(guide text: %s)' % ('no' if NO_GUIDE else 'yes'))
        return 0 if ok else 1
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
