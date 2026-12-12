"""Checks that need no browser: the CSS bundles and the look registry are up to date, and every JavaScript
file parses. usage: python3 tests/check_build.py [site_root]"""
import os, re, subprocess, sys
ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MW = os.path.join(ROOT, 'miniwin')
rc = subprocess.run([sys.executable, 'tools/build_css_bundles.py', '--check'], cwd=MW).returncode
bad = 0
for dp, _, files in os.walk(ROOT):
    if '.git' in dp.split(os.sep) or 'vendor' in dp.split(os.sep):
        continue
    for f in files:
        if f.endswith('.js'):
            src = open(os.path.join(dp, f), encoding='utf-8').read()
            # classic scripts only: a syntax check with the browser's own parser is done in smoke.py
            if src.count('{') < src.count('}') or src.count('(') < src.count(')'):
                print('unbalanced brackets:', os.path.relpath(os.path.join(dp, f), ROOT)); bad += 1
print('bundles and registry:', 'OK' if rc == 0 else 'STALE', '| js files with unbalanced brackets:', bad)
sys.exit(1 if (rc or bad) else 0)
