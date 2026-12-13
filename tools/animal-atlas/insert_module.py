"""Insert a new module into the catalogue at position AT, shifting later modules up by one.

Files are renamed with git mv (highest number first, so no name is ever taken), page numbers and
prev/next links are rewritten, and lab/modules.json is updated. 'was' lists are kept, so the
production rows (still on the original numbering) are matched by their original slugs.
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(sys.argv[1]); AT = int(sys.argv[2]); NEW = json.loads(sys.argv[3])
EXP, IMG, MJ = ROOT / 'experiments', ROOT / 'static/assets/img/modules', ROOT / 'lab/modules.json'
mods = json.loads(MJ.read_text(encoding='utf-8'))
assert not any(m['slug'] == NEW['slug'] for m in mods), 'already inserted'
assert (EXP / f"{NEW['slug']}.html").exists(), 'write the new page first'


def git(*a):
    subprocess.run(['git', '-C', str(ROOT), *a], check=True)


moves = []
for m in sorted(mods, key=lambda m: -m['no']):
    if m['no'] < AT:
        continue
    o, n = m['no'], m['no'] + 1
    old, new = m['slug'], f"{n:02d}-{m['slug'].split('-', 1)[1]}"
    git('mv', f'experiments/{old}.html', f'experiments/{new}.html')
    if (IMG / f'{old}.jpg').exists():
        git('mv', f'static/assets/img/modules/{old}.jpg', f'static/assets/img/modules/{new}.jpg')
    p = EXP / f'{new}.html'
    s = p.read_text(encoding='utf-8')
    counts = []
    for pat, rep in ((f'<title>Exp {o}:', f'<title>Exp {n}:'), (f'>Exp #{o}<', f'>Exp #{n}<'), (f'MODULE {o}<', f'MODULE {n}<'),
                     (f'Examination {o}:', f'Examination {n}:'), (f'XPRISM • Exp #{o} •', f'XPRISM • Exp #{n} •')):
        k = s.count(pat); s = s.replace(pat, rep); counts.append(k)
    p.write_text(s, encoding='utf-8', newline='')
    moves.append((o, n, counts))
    m['no'], m['slug'] = n, new

mods.insert(AT - 1, NEW)
mods.sort(key=lambda m: m['no'])
assert [m['no'] for m in mods] == list(range(1, len(mods) + 1))

# prose cross-references by number: PTZ points to MES
mes = next(m for m in mods if m['slug'].endswith('anticonvulsant-activity-mes-electroconvulsometer'))
ptz = EXP / f"{next(m for m in mods if m['slug'].endswith('anticonvulsant-activity-ptz-induced-seizures'))['slug']}.html"
s = ptz.read_text(encoding='utf-8')
s, k = re.subn(r'MES \(Exp #\d+\)', f'MES (Exp #{mes["no"]})', s)
assert k == 1
ptz.write_text(s, encoding='utf-8', newline='')

NAV_RE = re.compile(r'(?:<(a|span) class="site-nav-btn"[^>]*>[‹›]</\1>)+')


def nav(i):
    def a(m, kind, sym):
        return f'<a class="site-nav-btn" href="{m["slug"]}.html" title="{kind}: Exp #{m["no"]} {html.escape(m["title"], quote=True)}">{sym}</a>'
    prev = a(mods[i - 1], 'Previous', '‹') if i > 0 else '<span class="site-nav-btn" aria-disabled="true">‹</span>'
    nxt = a(mods[i + 1], 'Next', '›') if i < len(mods) - 1 else '<span class="site-nav-btn" aria-disabled="true">›</span>'
    return prev + nxt


for i, m in enumerate(mods):
    p = EXP / f'{m["slug"]}.html'
    s = p.read_text(encoding='utf-8')
    s, k = NAV_RE.subn(nav(i), s, count=1)
    assert k == 1, m['slug']
    p.write_text(s, encoding='utf-8', newline='')

MJ.write_text(json.dumps(mods, indent=1, ensure_ascii=False), encoding='utf-8', newline='')
bad = [x for x in moves if x[2] != [1, 1, 1, 1, 1]]
print(f'{len(moves)} modules moved up; {len(mods)} in the catalogue; pages needing a look: {bad}')
