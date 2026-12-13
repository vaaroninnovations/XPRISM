SP="C:/Users/drvar/AppData/Local/Temp/claude/s/608988655136/scratchpad"
cd F:/altvivo/XPRISM && cp experiments/02-laboratory-animals-in-pharmacology.html "$SP/atlas-prev.html" && python "$SP/gen_atlas.py" 02-laboratory-animals-in-pharmacology 2 "$SP/widths.json" >/dev/null && python - <<'PY'
import re
p='experiments/02-laboratory-animals-in-pharmacology.html'; s=open(p,encoding='utf-8').read()
prev=open(r'C:/Users/drvar/AppData/Local/Temp/claude/s/608988655136/scratchpad/atlas-prev.html',encoding='utf-8').read()
NAV=re.compile(r'(?:<(a|span) class="site-nav-btn"[^>]*>[‹›]</\1>)+')
s=NAV.sub(NAV.search(prev).group(0).replace('\\','\\\\'),s,count=1); open(p,'w',encoding='utf-8',newline='').write(s)
PY
git diff --no-index --stat "$SP/atlas-prev.html" experiments/02-laboratory-animals-in-pharmacology.html 2>/dev/null | tail -1
