"""Compare two snap.py captures (baseline vs refactored) and report every difference.

Known, intentional differences are reported separately so that anything else shows up as a regression.
"""
import json
import sys

A = json.load(open(sys.argv[1], encoding='utf-8'))   # baseline
B = json.load(open(sys.argv[2], encoding='utf-8'))   # refactored

RENAME = {'glass': 'modern-glass'}   # the old BIOS value for Modern Glass
norm = lambda k: RENAME.get(k, k)

regressions = []   # unexpected
timing = []        # capture read too early (transparent background or fallback font); see README 'Known limits'
expected = {}      # category -> list of notes


def note(cat, msg):
    expected.setdefault(cat, []).append(msg)


def reg(msg):
    regressions.append(msg)


def is_timing(f, a, b):
    if f == 'bodyBg':
        return 'rgba(0, 0, 0, 0)' in (a, b)
    if f == 'bodyFont':
        return 'Times New Roman' in (a, b)
    return False


def same(a, b):
    return json.dumps(a, sort_keys=True, ensure_ascii=False) == json.dumps(b, sort_keys=True, ensure_ascii=False)


# ---------- static: state, dropdown, BIOS help, guide ----------
for key in A['static']:
    a, b = A['static'][key], B['static'][key]
    sa, sb = a['state'], b['state']
    for f in ('html', 'body', 'toggle', 'labels', 'bundles', 'bodyBg', 'bodyFont', 'ls', 'oldretroOn', 'overlayOpen', 'errors'):
        if not same(sa[f], sb[f]):
            if is_timing(f, sa[f], sb[f]):
                timing.append(f'static[{key}].{f}: {sa[f]} / {sb[f]}')
            else:
                reg(f'static[{key}].state.{f}: {sa[f]} != {sb[f]}')
    if not same(a['select'], b['select']):
        reg(f'static[{key}].select options differ')
    if a['selected'] != b['selected']:
        reg(f'static[{key}].selected: {a["selected"]} != {b["selected"]}')
    if 'bios_options' in a or 'bios_options' in b:
        ao = [(norm(v), t) for v, t in a.get('bios_options') or []]
        bo = [(v, t) for v, t in b.get('bios_options') or []]
        if sorted(ao) != sorted(bo):
            reg(f'static[{key}] BIOS items differ (as a set): only old={sorted(set(ao)-set(bo))} only new={sorted(set(bo)-set(ao))}')
        elif [x[0] for x in ao] != [x[0] for x in bo]:
            note('BIOS popup order', f'{key}: now the dropdown order')
        ah = {norm(k): v for k, v in (a.get('bios_help') or {}).items()}
        bh = b.get('bios_help') or {}
        for k in sorted(set(ah) | set(bh)):
            if ah.get(k) != bh.get(k):
                if ah.get(k) in (None, '', 'undefined') and bh.get(k):
                    note('BIOS help: text was blank or missing before, now the default text', f'{key} -> {k}')
                else:
                    reg(f'static[{key}] BIOS help for {k} differs: {ah.get(k)!r} != {bh.get(k)!r}')
    ga, gb = a['guide'], b['guide']
    if sorted(ga['picks'], key=lambda p: p[0]) != sorted(gb['picks'], key=lambda p: p[0]):
        reg(f'static[{key}] guide buttons differ as a set')
    elif [p[0] for p in ga['picks']] != [p[0] for p in gb['picks']]:
        if key == 'luna':
            note('layout guide order', 'Platinum now comes before System 6 (dropdown order)')
    for k in ga['details']:
        if ga['details'][k] != gb['details'].get(k):
            reg(f'static[{key}] guide text for {k} differs')

# ---------- select: choosing a layout in the dropdown ----------
for case in A['select']:
    a, b = A['select'][case], B['select'][case]
    if not same(a['before'], b['before']):
        if any(is_timing(f, a['before'][f], b['before'][f]) for f in ('bodyBg', 'bodyFont') if not same(a['before'][f], b['before'][f])) and \
           all(is_timing(f, a['before'][f], b['before'][f]) for f in ('bodyBg', 'bodyFont') if not same(a['before'][f], b['before'][f])):
            timing.append(f'select {case}: starting state read too early')
        else:
            reg(f'select {case}: starting state differs')
    sa, sb = a['after'], b['after']
    for f in ('html', 'body', 'toggle', 'labels', 'bundles', 'bodyBg', 'bodyFont', 'ls', 'oldretroOn', 'errors'):
        if not same(sa[f], sb[f]):
            if is_timing(f, sa[f], sb[f]):
                timing.append(f'select {case}: {f}: {sa[f]} / {sb[f]}')
                continue
            if f == 'ls' and sa[f].get('miniwin-oldretro') != sb[f].get('miniwin-oldretro') \
                    and case.split('>')[1] in ('system6', 'nextstep', 'os2', 'beos'):
                note('dropdown: System 6 / NeXTSTEP / OS/2 / BeOS clear the saved OldRetro',
                     f'{case} ({f}: {sa[f].get("miniwin-oldretro")} -> {sb[f].get("miniwin-oldretro")})')
            elif f in ('labels', 'toggle') and case.split('>')[1] in ('system6', 'nextstep', 'os2', 'beos'):
                note('dropdown: System 6 / NeXTSTEP / OS/2 / BeOS clear the saved OldRetro (follow-on)', case)
            else:
                reg(f'select {case}: {f} differs: {sa[f]} != {sb[f]}')

# ---------- BIOS popup: choosing an item (the OldRetro screen) ----------
for tgt in A['bios']:
    a, b = A['bios'][tgt], B['bios'][tgt]
    if a['picked'] != b['picked']:
        reg(f'bios {tgt}: picked {a["picked"]} != {b["picked"]}')
    if not a['picked']:
        continue
    for f in ('html', 'body', 'toggle', 'labels', 'bundles', 'ls', 'oldretroOn', 'overlayOpen', 'errors'):
        if not same(a['after'][f], b['after'][f]):
            if tgt == 'plastik' and f in ('labels', 'ls', 'toggle'):
                note('BIOS: Plastik keeps the saved OldRetro, like the other Modern looks (it used to clear it)', f'bios plastik ({f})')
                continue
            reg(f'bios {tgt}: {f} differs: {a["after"][f]} != {b["after"][f]}')

# ---------- report ----------
print('cases compared: static', len(A['static']), '| select', len(A['select']), '| bios', len(A['bios']))
print()
print('CAPTURE TIMING (read before the look applied; not a difference, see README):', len(timing))
for t in timing[:12]:
    print('  ~', t)
print()
print('REGRESSIONS (unexpected):', len(regressions))
for r in regressions[:200]:
    print('  -', r)
print()
print('INTENTIONAL / EXPLAINED DIFFERENCES:')
for cat, items in expected.items():
    print(f'  * {cat}: {len(items)} case(s)')
    for it in items[:40]:
        print('      ', it)
