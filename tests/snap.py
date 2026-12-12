"""Capture the observable layout UI of a MiniWin site copy, for before/after comparison.

usage: python3 snap.py <base_url> <out.json> [--mode static|select|bios|all]
  static : per look, the page state, header labels, dropdown options, BIOS items and help, layout guide
  select : per (start state, target layout), the result of choosing the target in the Layout dropdown
  bios   : per target, the result of choosing the target in the OldRetro BIOS popup
"""
import json
import sys
from playwright.sync_api import sync_playwright

BASE = None   # set from the command line below, or by a script that imports this module (BASE = '...')
OUT = None
MODE = 'all'

# Layout keys (the saved value) that the UI shows. 'oldretro' is a mode, not a look.
LAYOUTS = [
    'retro', 'oldretro', 'luna', 'royale', 'zune', 'aqua', 'brushed',
    'platinum-lavender', 'platinum-lime', 'platinum-magenta',
    'system6', 'nextstep', 'os2', 'beos',
    'modern', 'modern-aqua', 'modern-aqua-yosemite', 'material', 'plastik', 'modern-glass',
    'aero', 'breeze', 'flat', 'flatmetro', 'fluent', 'adwaita', 'mica', 'oxygen', 'sequoia', 'liquid',
]

# Start states for the select tests: (name, saved style, saved oldretro flag)
START_STATES = [
    ('modern', 'modern-aqua', '0'),
    ('retro-plain', 'retro', '0'),
    ('oldretro', 'retro', '1'),
    ('oldretro-luna', 'luna', '1'),
    ('system6', 'system6', '0'),
]

INIT = """
(() => {
  try {
    localStorage.setItem('miniwin-language', 'en');
    localStorage.setItem('miniwin-reduce-motion', '1');
    localStorage.setItem('miniwin-kp-default', '0');
    const st = %s; const ol = %s;
    if (st) localStorage.setItem('miniwin-style', st);
    if (ol !== null) localStorage.setItem('miniwin-oldretro', ol);
  } catch (e) {}
})();
"""

LOCAL = ('127.0.0.1', 'localhost')


SETTLE_JS = """() => new Promise(resolve => {
  const ok = () => [...document.querySelectorAll('link[href*="css/bundles/"]')]
      .filter(l => !l.disabled).every(l => l.sheet);
  const start = Date.now();
  const tick = () => {
    if (ok() || Date.now() - start > 8000) return resolve(true);
    setTimeout(tick, 20);
  };
  tick();
})"""


def settle(page):
    """Wait until every enabled look bundle has loaded, then a short pause for the paint."""
    page.evaluate(SETTLE_JS)
    page.wait_for_timeout(150)


def new_page(browser, style, oldretro):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 860})
    init = INIT % (json.dumps(style), json.dumps(oldretro))
    ctx.add_init_script(init)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def route(r):
        url = r.request.url
        if any(h in url for h in LOCAL):
            return r.continue_()
        return r.abort()
    page.route('**/*', route)
    page.goto(BASE + '/miniwin/index.html', wait_until='load')
    # wait until the language is applied and the look's bundle has loaded (html.look-pending is removed then)
    page.wait_for_function("window.miniwinLanguageReady && document.body && !document.documentElement.classList.contains('look-pending')", timeout=20000)
    page.evaluate("window.miniwinLanguageReady.then(() => true)")
    page.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true")
    settle(page)
    page.wait_for_timeout(200)
    return ctx, page, errors


STATE_JS = """
() => {
  const b = document.body, h = document.documentElement;
  const toggle = document.getElementById('styleToggle');
  const labels = [...document.querySelectorAll('header.top .style-switch .style-label')].map(e => e.textContent);
  const css = (sel, prop) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : null; };
  const links = [...document.querySelectorAll('link[rel=stylesheet]')]
     .filter(l => /css\\/bundles\\//.test(l.getAttribute('href') || ''))
     .map(l => ({ href: l.getAttribute('href').split('?')[0], disabled: l.disabled }))
     .filter(l => !l.disabled).map(l => l.href);
  const ls = {};
  for (const k of ['miniwin-style','miniwin-oldretro','miniwin-retro-flavour','miniwin-modern-variant','miniwin-reduce-motion'])
    ls[k] = localStorage.getItem(k);
  return {
    html: [...h.classList].sort(),
    body: [...b.classList].sort(),
    toggle: toggle ? { theme: toggle.getAttribute('data-theme'), pressed: toggle.getAttribute('aria-pressed') } : null,
    labels,
    bundles: links,
    bodyBg: css('body', 'backgroundColor'),
    bodyFont: css('body', 'fontFamily'),
    ls,
    oldretroOn: b.classList.contains('oldretro-mode'),
    overlayOpen: (() => { const o = document.getElementById('settingsOverlay'); return !!o && !o.hidden; })(),
    errors: null,
  };
}
"""


def state(page):
    return page.evaluate(STATE_JS)


def open_settings(page):
    page.evaluate("window.miniwinOpenSettings()")
    page.wait_for_timeout(120)


def layout_options(page):
    return page.evaluate("""() => {
      const sel = document.getElementById('settingsLayoutSelect');
      if (!sel) return null;
      const out = [];
      [...sel.children].forEach(g => {
        if (g.tagName === 'OPTGROUP') [...g.children].forEach(o => out.push([g.label, o.value, o.textContent]));
        else out.push(['', g.value, g.textContent]);
      });
      return out;
    }""")


def set_layout_select(page, value):
    page.evaluate("""(v) => {
      const sel = document.getElementById('settingsLayoutSelect');
      sel.value = v;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }""", value)
    settle(page)


def bios_options(page):
    return page.evaluate("""() => {
      const pop = document.getElementById('biosPopup');
      if (!pop) return null;
      return [...pop.querySelectorAll('.bios-popup-opt')].map(b => [b.dataset.val || '', b.textContent]);
    }""")


def bios_open(page):
    page.evaluate("document.getElementById('biosModeItem').click()")
    page.wait_for_timeout(100)


def bios_pick(page, val):
    ok = page.evaluate("""(v) => {
      const b = document.querySelector('#biosPopup .bios-popup-opt[data-val="' + v + '"]');
      if (!b) return false;
      b.click();
      return true;
    }""", val)
    settle(page)
    return ok


def bios_help_for(page):
    """Hover (mouseenter) every BIOS popup option and record the help text it shows."""
    return page.evaluate("""() => {
      const pop = document.getElementById('biosPopup');
      const help = document.getElementById('biosHelp');
      if (!pop || !help) return null;
      const res = {};
      [...pop.querySelectorAll('.bios-popup-opt')].forEach(b => {
        b.dispatchEvent(new MouseEvent('mouseenter'));
        res[b.dataset.val || b.textContent] = help.textContent;
      });
      return res;
    }""")


def guide_snapshot(page):
    page.evaluate("document.querySelector('#themeGuideBtn').click()")
    page.wait_for_timeout(150)
    picks = page.evaluate("""() => [...document.querySelectorAll('.theme-guide .theme-guide-pick')].map(b => [b.dataset.key, b.textContent])""")
    details = {}
    for key, _ in picks:
        page.evaluate("(k) => document.querySelector('.theme-guide .theme-guide-pick[data-key=\"' + k + '\"]').click()", key)
        page.wait_for_timeout(30)
        details[key] = page.evaluate("() => { const d = document.querySelector('.theme-guide-detail'); return d ? d.innerText : null; }")
    return {'picks': picks, 'details': details}


def static_case(browser, key):
    if key == 'oldretro':
        style, ol = 'retro', '1'
    else:
        style, ol = key, '0'
    ctx, page, errors = new_page(browser, style, ol)
    out = {'state': state(page)}
    out['state']['errors'] = errors
    open_settings(page)
    out['select'] = layout_options(page)
    out['selected'] = page.evaluate("() => { const s = document.getElementById('settingsLayoutSelect'); return s ? s.value : null; }")
    if key == 'oldretro' or page.evaluate("document.body.classList.contains('oldretro-mode')"):
        bios_open(page)
        out['bios_options'] = bios_options(page)
        out['bios_help'] = bios_help_for(page)
        page.evaluate("document.getElementById('biosPopup').hidden = true")
    out['guide'] = guide_snapshot(page)
    ctx.close()
    return out


def select_case(browser, start, target):
    name, style, ol = start
    ctx, page, errors = new_page(browser, style, ol)
    open_settings(page)
    before = state(page)
    set_layout_select(page, target)
    after = state(page)
    ctx.close()
    return {'before': before, 'after': after, 'errors': errors}


def bios_case(browser, target):
    ctx, page, errors = new_page(browser, 'retro', '1')
    open_settings(page)
    bios_open(page)
    # the old BIOS used the value 'glass' for Modern Glass; the refactored one uses the layout key
    ok = bios_pick(page, target)
    if not ok and target == 'modern-glass':
        ok = bios_pick(page, 'glass')
    after = state(page)
    ctx.close()
    return {'picked': ok, 'after': after, 'errors': errors}


def main():
    result = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        if MODE in ('static', 'all'):
            result['static'] = {}
            for key in LAYOUTS:
                result['static'][key] = static_case(browser, key)
                print('static', key, flush=True)
        if MODE in ('select', 'all'):
            result['select'] = {}
            for st in START_STATES:
                for tgt in LAYOUTS:
                    k = st[0] + '>' + tgt
                    result['select'][k] = select_case(browser, st, tgt)
                print('select start', st[0], flush=True)
        if MODE in ('bios', 'all'):
            result['bios'] = {}
            for tgt in LAYOUTS:
                result['bios'][tgt] = bios_case(browser, tgt)
            print('bios done', flush=True)
        browser.close()
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(result, fh, ensure_ascii=False, indent=1, sort_keys=True)
    print('wrote', OUT)


if __name__ == '__main__':
    BASE = sys.argv[1].rstrip('/')
    OUT = sys.argv[2]
    MODE = sys.argv[sys.argv.index('--mode') + 1] if '--mode' in sys.argv else 'all'
    main()
