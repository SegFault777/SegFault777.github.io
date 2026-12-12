#!/usr/bin/env python3
"""Build the MiniWin look files: one stylesheet per look (css/bundles/<look>.css) and the look registry
(js/theme/looks-registry.js). Both come from looks.json, the one list of looks; the registry is what the scripts read.

To add a look, see README.md ('Adding a layout'): add it to looks.json, add its CSS and @import, run this script.

Why: css/main.css @imports 55 files (~380 KB) on every visit, one after another, whatever look is
chosen. Most of that is other looks' rules. Each look needs only the rules that can match its body
classes, so this script splits the rules by the theme class their selectors require:

  * a selector whose positive class names (outside :not()) include no look class is "shared" and
    goes into every bundle;
  * a selector that requires a look class goes into the bundle of every look whose class set
    intersects it (a superset is always safe; excluding a rule is safe only when none of its
    required classes can be present in that look).

Rules keep their original order inside each bundle, so the cascade is unchanged. @media blocks are
split recursively; @keyframes / @font-face and other at-rules are kept in every bundle.
Source files live in role folders (css/foundation, typography, components, settings, motion, themes/retro,
themes/modern); css/main.css lists them in cascade order and is the only place that order is defined.
Run:  python3 tools/build_css_bundles.py   (from the miniwin/ folder). Re-run after editing any css/**/*.css.
Use  --check  to verify that the committed bundles are up to date without writing anything.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                      # miniwin/
CSS = os.path.join(ROOT, 'css')
OUT = os.path.join(CSS, 'bundles')

# The import order of main.css -- the cascade order (paths relative to css/). Do not reorder.
MAIN = open(os.path.join(CSS, 'main.css'), encoding='utf-8').read()
ORDER = re.findall(r'@import url\("([^"?]+)', MAIN)

# The looks come from looks.json (the one list of looks). A look's bundle keeps every rule whose selectors need one
# of the look's identifying classes (identity() below), so each bundle holds only the rules that can match it.
REGISTRY_PATH = os.path.join(ROOT, 'looks.json')
REGISTRY_JS = os.path.join(ROOT, 'js', 'theme', 'looks-registry.js')
GUIDE_JS = os.path.join(ROOT, 'js', 'ui', 'theme-help-data.js')

KEY_RE = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
CLASS_RE = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
HELP_RE = re.compile(r'^[A-Za-z0-9]+$')
SIDES = ('retro', 'modern')
KINDS = ('look', 'oldretro')
# added by the registry itself (the side and the Platinum family), so a look never lists them
RESERVED_CLASSES = ('modern-mode', 'platinum-mode')
FIELDS = ('key', 'label', 'side', 'kind', 'platinum', 'classes', 'accent', 'glass', 'terrain', 'help')


def identity(e):
    """The body classes that identify a look: the Platinum family class, its own classes and its accent class.
    These also decide which rules go into its bundle (the modern side class is not one of them)."""
    return (['platinum-mode'] if e['platinum'] else []) + e['classes'] + ([e['accent']] if e['accent'] else [])


def load_registry():
    """Read looks.json and return the entries in menu order. Stops with every problem listed if the file is not valid."""
    with open(REGISTRY_PATH, encoding='utf-8') as fh:
        raw_list = json.load(fh)['looks']
    errors, entries, seen, owner = [], [], set(), {}
    for raw in raw_list:
        e = {
            'key': raw.get('key', ''),
            'label': raw.get('label', ''),
            'side': raw.get('side', ''),
            'kind': raw.get('kind', 'look'),
            'platinum': bool(raw.get('platinum', False)),
            'classes': list(raw.get('classes', [])),
            'accent': raw.get('accent') or None,
            'glass': bool(raw.get('glass', False)),
            'terrain': bool(raw.get('terrain', False)),
            'help': raw.get('help') or None,
        }
        where = 'looks.json, ' + repr(e['key'])
        if not KEY_RE.match(e['key']):
            errors.append(where + ': the key must be lowercase words joined by "-"')
        if e['key'] in seen:
            errors.append(where + ': duplicate key')
        seen.add(e['key'])
        if not e['label']:
            errors.append(where + ': label is empty')
        if e['side'] not in SIDES:
            errors.append(where + ': side must be "retro" or "modern"')
        if e['kind'] not in KINDS:
            errors.append(where + ': kind must be "look" or "oldretro"')
        if e['platinum'] and e['side'] != 'retro':
            errors.append(where + ': a Platinum look belongs to the retro side')
        if e['help'] and not HELP_RE.match(e['help']):
            errors.append(where + ': help must be letters and digits only')
        for c in e['classes'] + ([e['accent']] if e['accent'] else []):
            if not CLASS_RE.match(c):
                errors.append(f'{where}: {c!r} is not a valid class name')
            if c in RESERVED_CLASSES:
                errors.append(f'{where}: {c!r} is added by the registry itself, do not list it')
        if e['kind'] == 'oldretro' and identity(e):
            errors.append(where + ': the OldRetro mode has no classes of its own')
        if e['kind'] == 'look' and not identity(e) and e['key'] not in ('retro', 'modern'):
            errors.append(where + ': a look needs at least one class to be recognised')
        for c in identity(e):
            if c != 'platinum-mode' and owner.get(c, e['key']) != e['key']:
                errors.append(f"{where}: class {c!r} already belongs to {owner[c]!r}")
            owner.setdefault(c, e['key'])
        entries.append(e)
    if errors:
        sys.exit('\n'.join(['looks.json is not valid:'] + ['  ' + x for x in errors]))
    return entries


def css_source_text():
    """Every source stylesheet (not the generated bundles), in one string."""
    return ''.join(open(os.path.join(CSS, f), encoding='utf-8').read() for f in ORDER)


def check_registry(entries):
    """Warnings for what a new look usually forgets. They do not stop the build."""
    warnings = []
    css = css_source_text()
    guide = open(GUIDE_JS, encoding='utf-8').read() if os.path.exists(GUIDE_JS) else ''
    guide_keys = set(re.findall(r'^\s*"([a-z0-9-]+)"\s*:\s*\{', guide, re.M))
    for e in entries:
        k = e['key']
        if e['kind'] == 'look' and k not in ('retro', 'modern'):
            for c in identity(e):
                if c != 'platinum-mode' and not re.search(r'\.' + re.escape(c) + r'(?![\w-])', css):
                    warnings.append(f'{k}: no stylesheet uses .{c}, so the look changes nothing')
            if not re.search(r'\.th-' + re.escape(k) + r'(?![\w-])', css):
                warnings.append(f'{k}: no dropdown style for it (add button.th-{k} to its CSS)')
        if k not in guide_keys:
            warnings.append(f'{k}: no layout guide text in js/ui/theme-help-data.js')
    if os.path.isdir(OUT):
        for name in sorted(os.listdir(OUT)):
            if name.endswith('.css') and name[:-4] not in LOOKS and name != ALL + '.css':
                warnings.append(f'css/bundles/{name} belongs to no look any more (delete it)')
    return warnings


def registry_js(entries):
    """The generated js/theme/looks-registry.js: the same entries, as data the scripts read."""
    rows = [{f: e[f] for f in FIELDS} for e in entries]
    return ('/* GENERATED from looks.json by tools/build_css_bundles.py -- do not edit; change looks.json and rebuild. */\n'
            '(() => {\n'
            '  const MW = (window.MiniWin = window.MiniWin || {});\n'
            '  /* every look and the OldRetro mode, in menu order (js/theme/looks.js derives the rest from this) */\n'
            '  MW.lookRegistry = ' + json.dumps(rows, ensure_ascii=False, indent=2) + ';\n'
            '})();\n')


ENTRIES = load_registry()
# look -> the body classes that identify it (the OldRetro mode is not a look and has no bundle)
LOOKS = {e['key']: set(identity(e)) for e in ENTRIES if e['kind'] == 'look'}
THEME_CLASSES = set().union(*LOOKS.values())
# 'all' is not a look: it is every rule in cascade order, one file instead of main.css's 55 chained @imports
# (used by the home page, which shows whichever look MiniWin has chosen).
ALL = 'all'


def strip_comments(s):
    """Remove /* */ comments, leaving strings alone."""
    out, i, n = [], 0, len(s)
    while i < n:
        c = s[i]
        if c in '"\'':
            j = i + 1
            while j < n and s[j] != c:
                j += 2 if s[j] == '\\' else 1
            out.append(s[i:j + 1]); i = j + 1
        elif s.startswith('/*', i):
            j = s.find('*/', i + 2)
            i = n if j < 0 else j + 2
        else:
            out.append(c); i += 1
    return ''.join(out)


def split_top(s):
    """Parse a stylesheet into nodes: ('rule', selector, body) | ('block', prelude, [nodes]) | ('raw', text)."""
    nodes, i, n = [], 0, len(s)
    while i < n:
        # skip whitespace
        while i < n and s[i].isspace():
            i += 1
        if i >= n:
            break
        start = i
        depth_str = None
        # read prelude up to '{' or ';' at this level
        while i < n and s[i] not in '{;':
            if s[i] in '"\'':
                q = s[i]; i += 1
                while i < n and s[i] != q:
                    i += 2 if s[i] == '\\' else 1
            i += 1
        if i >= n:
            nodes.append(('raw', s[start:].strip())); break
        prelude = s[start:i].strip()
        if s[i] == ';':
            nodes.append(('raw', prelude + ';')); i += 1; continue
        # block: find matching '}'
        j, depth = i, 0
        while j < n:
            c = s[j]
            if c in '"\'':
                q = c; j += 1
                while j < n and s[j] != q:
                    j += 2 if s[j] == '\\' else 1
            elif c == '{':
                depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0:
                    break
            j += 1
        body = s[i + 1:j]
        i = j + 1
        if prelude.startswith('@media') or prelude.startswith('@supports'):
            nodes.append(('block', prelude, split_top(body)))
        elif prelude.startswith('@'):
            nodes.append(('raw', prelude + '{' + body + '}'))
        else:
            nodes.append(('rule', prelude, body))
    return nodes


NOT_RE = re.compile(r':not\((?:[^()]|\([^()]*\))*\)')
CLASS_RE = re.compile(r'\.([A-Za-z_][\w-]*)')


def selector_look_classes(sel):
    """Positive look classes a single selector requires (':not(.x)' does not count)."""
    prev = None
    while prev != sel:
        prev, sel = sel, NOT_RE.sub('', sel)
    return {c for c in CLASS_RE.findall(sel) if c in THEME_CLASSES}


def split_selectors(prelude):
    parts, depth, cur = [], 0, ''
    for c in prelude:
        if c == '(':
            depth += 1
        elif c == ')':
            depth -= 1
        if c == ',' and depth == 0:
            parts.append(cur.strip()); cur = ''
        else:
            cur += c
    if cur.strip():
        parts.append(cur.strip())
    return parts


def rule_needs(prelude):
    """None = shared (matches every look); otherwise the set of look classes the rule can match under."""
    needs = set()
    for sel in split_selectors(prelude):
        k = selector_look_classes(sel)
        if not k:
            return None
        needs |= k
    return needs


def keep_for(look, needs):
    if needs is None or look == ALL:
        return True
    return bool(needs & LOOKS[look])


def filter_nodes(nodes, look):
    out = []
    for node in nodes:
        if node[0] == 'raw':
            out.append(node[1])
        elif node[0] == 'rule':
            if keep_for(look, rule_needs(node[1])):
                out.append(node[1] + '{' + node[2] + '}')
        elif node[0] == 'block':
            inner = filter_nodes(node[2], look)
            if inner:
                out.append(node[1] + '{' + ''.join(inner) + '}')
    return out


def minify(css):
    """Collapse whitespace outside strings and drop the spaces around { } ; , (safe in CSS)."""
    out, i, n = [], 0, len(css)
    pending_space = False
    while i < n:
        c = css[i]
        if c in '"\'':
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == '\\' else 1
            if pending_space and out and out[-1] not in '{};,':
                out.append(' ')
            pending_space = False
            out.append(css[i:j + 1]); i = j + 1
            continue
        if c.isspace():
            pending_space = True; i += 1; continue
        if pending_space and out and out[-1] not in '{};,(' and c not in '{};,)':
            out.append(' ')
        pending_space = False
        out.append(c); i += 1
    s = ''.join(out)
    s = re.sub(r';}', '}', s)
    return s


URL_RE = re.compile(r'url\(\s*(["\']?)(?!data:|https?:|//|/|#)([^"\')]+?)\1\s*\)')


def rebase_urls(css, src_dir):
    """A file's url(...) paths are relative to the file's own folder; a bundle lives in css/bundles/.
    Rewrite each local path so it points at the same file from there."""
    def fix(m):
        target = os.path.normpath(os.path.join(src_dir, m.group(2)))
        rel = os.path.relpath(target, OUT).replace(os.sep, '/')
        return 'url(' + m.group(1) + rel + m.group(1) + ')'
    return URL_RE.sub(fix, css)


def load_nodes():
    """Parse every source file once, in cascade order."""
    nodes = []
    for f in ORDER:
        path = os.path.join(CSS, f)
        text = strip_comments(open(path, encoding='utf-8').read())
        nodes += split_top(rebase_urls(text, os.path.dirname(path)))
    return nodes


def build(look, nodes=None):
    """An @import is only valid before every other rule, so the ones collected from the source files (web fonts)
    are moved to the top of the bundle (each once); everything else keeps its cascade order."""
    parts = filter_nodes(nodes if nodes is not None else load_nodes(), look)
    imports, rest = [], []
    for part in parts:
        if part.startswith('@import'):
            if part not in imports:
                imports.append(part)
        else:
            rest.append(part)
    return minify(''.join(imports + rest))


HEADER = '/* MiniWin look: {} -- generated by tools/build_css_bundles.py, do not edit */\n'


def read_text(path):
    return open(path, encoding='utf-8').read() if os.path.exists(path) else None


def main():
    check = '--check' in sys.argv[1:]
    for w in check_registry(ENTRIES):
        print('warning:', w, file=sys.stderr)
    stale = []
    registry = registry_js(ENTRIES)
    if check:
        if read_text(REGISTRY_JS) != registry:
            stale.append('js/theme/looks-registry.js')
    else:
        with open(REGISTRY_JS, 'w', encoding='utf-8') as fh:
            fh.write(registry)
        print('wrote js/theme/looks-registry.js')
    nodes = load_nodes()
    if not check:
        os.makedirs(OUT, exist_ok=True)
    total = 0
    for look in list(LOOKS) + [ALL]:
        text = build(look, nodes)
        if text.count('{') != text.count('}'):
            sys.exit('unbalanced braces in ' + look)
        out = HEADER.format(look) + text
        path = os.path.join(OUT, look + '.css')
        if check:
            if read_text(path) != out:
                stale.append(look)
            continue
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(out)
        total += len(text.encode())
        print(f'{look:22s} {len(text.encode()):7d} bytes')
    if check:
        if stale:
            sys.exit('stale (run python3 tools/build_css_bundles.py): ' + ', '.join(stale))
        print('all bundles and the look registry are up to date')
        return
    print('total', total)


if __name__ == '__main__':
    main()
