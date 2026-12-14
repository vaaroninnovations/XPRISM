/* XPRISM shared lab bench.
   The tiled wall, epoxy bench, glassware, metals, silicone tubing and smoked-drum kymograph
   for the organ-bath stations, drawn to match the rig in Exp 13 and Exp 18.
   Each module keeps its own geometry and simulation: this file supplies only the materials
   (under the gradient ids the modules already use) and the fittings. */

// The room alone: for modules that keep their own instruments
const LAB_ROOM_DEFS = `
  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset=".35" stop-color="#1e293b"/><stop offset=".85" stop-color="#0f172a"/><stop offset="1" stop-color="#020617"/></linearGradient>
  <radialGradient id="spot" cx=".5" cy=".32" r=".68"><stop offset="0" stop-color="#60a5fa" stop-opacity=".18"/><stop offset=".45" stop-color="#38bdf8" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <pattern id="labTile" width="60" height="34" patternUnits="userSpaceOnUse"><rect width="59" height="33" fill="#1e293b" fill-opacity=".35" stroke="#475569" stroke-width=".8" stroke-opacity=".3"/><line x1="0" y1="0" x2="59" y2="0" stroke="#94a3b8" stroke-width=".6" stroke-opacity=".25"/></pattern>
  <linearGradient id="bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2530"/><stop offset=".25" stop-color="#141a22"/><stop offset=".7" stop-color="#0d1117"/><stop offset="1" stop-color="#06090d"/></linearGradient>
  <linearGradient id="labBevel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94a3b8"/><stop offset=".4" stop-color="#cbd5e1"/><stop offset="1" stop-color="#334155"/></linearGradient>`;

// The room plus the glass, metals and fluids of the organ-bath rig
const LAB_DEFS = `${LAB_ROOM_DEFS}
  <filter id="labSoft" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="3"/></filter>
  <linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".65"/><stop offset=".1" stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#f0f9ff" stop-opacity=".12"/><stop offset=".65" stop-color="#e0f2fe" stop-opacity=".18"/><stop offset=".9" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#bae6fd" stop-opacity=".6"/></linearGradient>
  <linearGradient id="glassEdge" x1="0" x2="1"><stop offset="0" stop-color="#7dd3fc" stop-opacity=".85"/><stop offset=".3" stop-color="#fff" stop-opacity=".95"/><stop offset=".7" stop-color="#38bdf8" stop-opacity=".75"/><stop offset="1" stop-color="#0284c7" stop-opacity=".85"/></linearGradient>
  <linearGradient id="liquid" x1="0" x2="1"><stop offset="0" stop-color="#38bdf8" stop-opacity=".55"/><stop offset=".25" stop-color="#bae6fd" stop-opacity=".42"/><stop offset=".7" stop-color="#7dd3fc" stop-opacity=".48"/><stop offset="1" stop-color="#0284c7" stop-opacity=".6"/></linearGradient>
  <linearGradient id="jacketW" x1="0" x2="1"><stop offset="0" stop-color="#0284c7" stop-opacity=".3"/><stop offset=".3" stop-color="#7dd3fc" stop-opacity=".12"/><stop offset=".7" stop-color="#bae6fd" stop-opacity=".18"/><stop offset="1" stop-color="#0369a1" stop-opacity=".35"/></linearGradient>
  <linearGradient id="steel" x1="0" x2="1"><stop offset="0" stop-color="#334155"/><stop offset=".18" stop-color="#94a3b8"/><stop offset=".42" stop-color="#fff"/><stop offset=".68" stop-color="#cbd5e1"/><stop offset="1" stop-color="#1e293b"/></linearGradient>
  <linearGradient id="steelH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#475569"/><stop offset=".25" stop-color="#f8fafc"/><stop offset=".65" stop-color="#94a3b8"/><stop offset="1" stop-color="#1e293b"/></linearGradient>
  <linearGradient id="castIron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#475569"/><stop offset=".2" stop-color="#334155"/><stop offset=".65" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fef08a"/><stop offset=".25" stop-color="#eab308"/><stop offset=".6" stop-color="#ca8a04"/><stop offset=".85" stop-color="#a16207"/><stop offset="1" stop-color="#713f12"/></linearGradient>
  <linearGradient id="brassH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef08a"/><stop offset=".3" stop-color="#eab308"/><stop offset=".7" stop-color="#ca8a04"/><stop offset="1" stop-color="#713f12"/></linearGradient>
  <linearGradient id="smokedDrum" x1="0" x2="1"><stop offset="0" stop-color="#06090e"/><stop offset=".1" stop-color="#111620"/><stop offset=".35" stop-color="#1c2432"/><stop offset=".55" stop-color="#243042"/><stop offset=".75" stop-color="#17202c"/><stop offset=".92" stop-color="#0c1017"/><stop offset="1" stop-color="#05070b"/></linearGradient>
  <linearGradient id="circBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset=".3" stop-color="#1e293b"/><stop offset=".85" stop-color="#0f172a"/><stop offset="1" stop-color="#090d14"/></linearGradient>
  <linearGradient id="tissueGrad" x1="0" x2="1"><stop offset="0" stop-color="#fb7185"/><stop offset=".22" stop-color="#fda4af"/><stop offset=".48" stop-color="#ffe4e6"/><stop offset=".75" stop-color="#f43f5e"/><stop offset="1" stop-color="#be123c"/></linearGradient>`;

const LAB_STILL = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function labRoom(benchY = 470) {
  return `<rect width="1000" height="${benchY}" fill="url(#wall)"/><rect width="1000" height="${benchY}" fill="url(#labTile)"/><rect width="1000" height="${benchY}" fill="url(#spot)"/>
    <rect y="${benchY - 3}" width="1000" height="6" fill="url(#labBevel)"/>
    <rect y="${benchY + 3}" width="1000" height="${557 - benchY}" fill="url(#bench)"/>
    <rect y="${benchY + 3}" width="1000" height="${557 - benchY}" filter="url(#grain)" opacity=".7"/>
    <rect y="${benchY + 4}" width="1000" height="2" fill="#fff" opacity=".07"/>`;
}

// Soft contact shadows where equipment meets the bench: [[centre x, y, half width], ...]
const labShadows = list => list.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y + 2}" rx="${r}" ry="${Math.max(3.5, r * 0.1)}" fill="#000" opacity=".5" filter="url(#labSoft)"/>`).join('');

// Translucent silicone tubing: dark edge, tinted wall, one line of highlight
function labTube(d, w = 6, o = {}) {
  const round = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
  return `<path d="${d}" ${round} stroke="#0f172a" stroke-opacity=".5" stroke-width="${w + 1.6}"/><path d="${d}" ${round} stroke="${o.fill || '#cbd5e1'}" stroke-opacity=".62" stroke-width="${w}"/><path d="${d}" ${round} stroke="#fff" stroke-opacity=".7" stroke-width="${Math.max(0.8, w * 0.22)}" transform="translate(${-w * 0.16} ${-w * 0.16})"/>`;
}

// What is moving inside a tube; shown and advanced by labFlowTick
const labFlowPath = (id, d, w = 2.4, c = '#7dd3fc') => `<path id="${id}" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="2 10" stroke-linecap="round" opacity="0"/>`;

function labFlowTick(id, on, dt, speed = 48) {
  const e = document.getElementById(id);
  if (!e) return;
  e.setAttribute('opacity', on ? 0.85 : 0);
  if (!on || LAB_STILL) return;
  const off = (parseFloat(e.dataset.off || 0) - dt * speed) % 120;
  e.dataset.off = off;
  e.setAttribute('stroke-dashoffset', off.toFixed(1));
}

function labStandBase(x, y, w, h = 10) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="url(#castIron)" stroke="#475569" stroke-width=".7"/><rect x="${x + 3}" y="${y + 1}" width="${w - 6}" height="1.2" fill="#fff" opacity=".18"/>`;
}

function labBoss(x, y, w = 22, h = 18) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#castIron)" stroke="#475569" stroke-width=".7"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="4" fill="url(#brass)" stroke="#78350f" stroke-width=".7"/><rect x="${x + w / 2 - 1.2}" y="${y - 5}" width="2.4" height="5" fill="url(#brassH)"/><rect x="${x + w / 2 - 4}" y="${y - 7}" width="8" height="2.6" rx="1" fill="url(#brass)"/>`;
}

// A length of intestine: bulges along its length, cross folds and a wet highlight
function labIleum(cx, tt, tb, w) {
  const h = tb - tt, n = 8, pts = [];
  const half = i => { const t = i / n; return w * (0.62 + 0.4 * Math.sin(t * Math.PI)) + (i % 2 ? w * 0.1 : -w * 0.04); };
  for (let i = 0; i <= n; i++) pts.push([cx - half(i), tb - h * i / n]);
  for (let i = n; i >= 0; i--) pts.push([cx + half(i), tb - h * i / n]);
  const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = `M${mid(pts[pts.length - 1], pts[0])}`;
  pts.forEach((p, i) => { d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[(i + 1) % pts.length])}`; });
  const folds = [0.18, 0.36, 0.54, 0.72, 0.86].map(f => {
    const y = tb - h * f, c = half(Math.round(f * n)) * 0.88;
    return `<path d="M${(cx - c).toFixed(1)} ${y.toFixed(1)}Q${cx} ${(y + 2.5).toFixed(1)} ${(cx + c).toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#be123c" stroke-width="1.2" stroke-opacity=".35"/>`;
  }).join('');
  return `<path d="${d}Z" fill="url(#tissueGrad)" stroke="#9f1239" stroke-width="1" stroke-opacity=".5"/><path d="M${cx - 2} ${(tb - 6).toFixed(1)}Q${(cx - 2 - w * 0.3).toFixed(1)} ${((tb + tt) / 2).toFixed(1)} ${cx - 2} ${(tt + 6).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>${folds}`;
}

// Digital kymograph (black drum on a steel spindle over a brushed-aluminium control base).
// Everything the modules update each frame keeps its id. Options place it in a scene:
//   x0, x1  drum faces (the writing lever's point sits on the drum between them)
//   top, bot  drum top and bottom;  by  top of the control base (bench under it at by + 84)
//   clip  id of the clipPath the trace is drawn in (made here);  stem  length of the spindle above the drum
function labKymograph(o = {}) {
  const x0 = o.x0 ?? 712, x1 = o.x1 ?? 918, top = o.top ?? 72, bot = o.bot ?? 400, by = o.by ?? 444, clip = o.clip || 'kymoClip', stem = o.stem ?? 52;
  const cx = (x0 + x1) / 2, w = x1 - x0, ry = Math.max(5, w * 0.035);
  const DRUM = `M${x0} ${top} L${x0} ${bot} A${w / 2} ${ry} 0 0 0 ${x1} ${bot} L${x1} ${top} Z`;
  const mid = (top + bot) / 2;
  // faint seams that move with the drum (every 20 px, so the shift can wrap)
  const stripes = Array.from({ length: Math.ceil(w / 20) + 2 }, (_, i) => `<rect x="${x0 + i * 20}" y="${top}" width="1.2" height="${bot - top}" fill="#fff" opacity=".035"/>`).join('');
  // scales printed on the bare drum (hidden once paper is wrapped on): a mm ruler down the joint and a band round the middle
  const rx = x0 + w * 0.42;
  const scale = `<line x1="${rx}" x2="${rx}" y1="${top + 4}" y2="${bot - 2}" stroke="#e5e7eb" stroke-width=".7" opacity=".75"/>` +
    Array.from({ length: Math.floor((bot - top - 8) / 4) }, (_, i) => `<line x1="${rx - (i % 5 ? 3 : 6)}" x2="${rx}" y1="${top + 6 + i * 4}" y2="${top + 6 + i * 4}" stroke="#e5e7eb" stroke-width=".45" opacity=".6"/>`).join('') +
    `<line x1="${x0}" x2="${x1}" y1="${mid}" y2="${mid}" stroke="#cbd5e1" stroke-width=".5" opacity=".45"/>` +
    Array.from({ length: Math.floor(w / 4) }, (_, i) => `<line x1="${x0 + 2 + i * 4}" x2="${x0 + 2 + i * 4}" y1="${mid - (i % 5 ? 2.5 : 5)}" y2="${mid + (i % 5 ? 2.5 : 5)}" stroke="#cbd5e1" stroke-width=".45" opacity=".45"/>`).join('') +
    `<rect x="${rx + 30}" y="${mid - 14}" width="6" height="28" rx="1.5" fill="#000" stroke="#2a2d33" stroke-width=".6"/>`;
  // base: 262 x 80, drawn in its own coordinates and placed under the drum
  const bx = cx - 131;
  const key = (x, y, t, act) => `<g${act ? ` class="hot" data-act="${act}"` : ''}><rect x="${x}" y="${y}" width="11" height="8" rx="1.6" fill="url(#kgKey)" stroke="#1f2937" stroke-width=".5"/><text x="${x + 5.5}" y="${y + 5.6}" font-size="3.4" fill="#e5e7eb" text-anchor="middle" font-weight="700" font-family="Inter, sans-serif">${t}</text></g>`;
  const ticks = Array.from({ length: 21 }, (_, i) => { const a = (-135 + i * 13.5) * Math.PI / 180, r1 = 11, r2 = i % 5 ? 12.6 : 13.6; return `<line x1="${(Math.sin(a) * r1).toFixed(2)}" y1="${(-Math.cos(a) * r1).toFixed(2)}" x2="${(Math.sin(a) * r2).toFixed(2)}" y2="${(-Math.cos(a) * r2).toFixed(2)}" stroke="#374151" stroke-width=".5"/>`; }).join('');
  const knurl = (x, y, ww, h) => `<rect x="${x}" y="${y}" width="${ww}" height="${h}" rx="2" fill="url(#kgSteel)" stroke="#475569" stroke-width=".5"/>` + Array.from({ length: Math.floor(ww / 2.2) }, (_, i) => `<line x1="${x + 1.5 + i * 2.2}" x2="${x + 1.5 + i * 2.2}" y1="${y + 1}" y2="${y + h - 1}" stroke="#475569" stroke-width=".5" opacity=".7"/>`).join('');
  return `<g>
    <defs>
      <clipPath id="${clip}"><rect x="${x0}" y="${top}" width="${w}" height="${bot - top + ry}"/></clipPath>
      <linearGradient id="kgSteel" x1="0" x2="1"><stop offset="0" stop-color="#6b7280"/><stop offset=".3" stop-color="#e5e7eb"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".75" stop-color="#9ca3af"/><stop offset="1" stop-color="#4b5563"/></linearGradient>
      <linearGradient id="kgDrum" x1="0" x2="1"><stop offset="0" stop-color="#050608"/><stop offset=".22" stop-color="#16181d"/><stop offset=".45" stop-color="#2a2d33"/><stop offset=".6" stop-color="#1a1c21"/><stop offset="1" stop-color="#030304"/></linearGradient>
      <linearGradient id="kgAlu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset=".5" stop-color="#d4d8de"/><stop offset="1" stop-color="#aeb4bc"/></linearGradient>
      <linearGradient id="kgAluTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5e7eb"/><stop offset="1" stop-color="#f8fafc"/></linearGradient>
      <linearGradient id="kgPanel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f4f6"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient>
      <linearGradient id="kgLcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
      <linearGradient id="kgKey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5563"/><stop offset="1" stop-color="#1f2937"/></linearGradient>
      <linearGradient id="kgShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset=".2" stop-color="#000" stop-opacity=".1"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></linearGradient>
      <radialGradient id="kgKnob" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#f9fafb"/><stop offset=".6" stop-color="#9ca3af"/><stop offset="1" stop-color="#4b5563"/></radialGradient>
    </defs>
    ${typeof labShadows === 'function' ? labShadows([[cx, by + 84, 138]]) : ''}
    <!-- spindle above the drum: knurled knob, collar with clamp lever -->
    <rect x="${cx - 6}" y="${top - stem}" width="12" height="${stem}" fill="url(#kgSteel)"/>
    ${knurl(cx - 16, top - stem - 14, 32, 10)}<rect x="${cx - 5}" y="${top - stem - 5}" width="10" height="6" fill="url(#kgSteel)"/>
    <rect x="${cx - 14}" y="${top - stem + 6}" width="28" height="12" rx="2" fill="url(#kgSteel)" stroke="#6b7280" stroke-width=".5"/><circle cx="${cx + 11}" cy="${top - stem + 12}" r="1.3" fill="#374151"/>
    <path d="M${cx - 14} ${top - stem + 10} L${cx - 22} ${top - stem + 10} L${cx - 27} ${top - stem + 30}" fill="none" stroke="url(#kgSteel)" stroke-width="3.2" stroke-linecap="round"/><path d="M${cx - 14} ${top - stem + 10} L${cx - 22} ${top - stem + 10} L${cx - 27} ${top - stem + 30}" fill="none" stroke="#4b5563" stroke-width=".5"/>
    <!-- spindle below the drum, collar and flange on the base -->
    <rect x="${cx - 6}" y="${bot}" width="12" height="${by - bot}" fill="url(#kgSteel)"/>
    <rect x="${cx - 14}" y="${by - 20}" width="28" height="18" rx="2" fill="url(#kgSteel)" stroke="#6b7280" stroke-width=".5"/><circle cx="${cx + 2}" cy="${by - 12}" r="1.4" fill="#1f2937"/>
    <ellipse cx="${cx}" cy="${by}" rx="34" ry="4.5" fill="url(#kgSteel)" stroke="#6b7280" stroke-width=".5"/>
    <!-- control base -->
    <g transform="translate(${bx} ${by - 4})" font-family="Inter, sans-serif">
      <ellipse cx="22" cy="84.5" rx="9" ry="2.4" fill="#1f2937"/><ellipse cx="240" cy="84.5" rx="9" ry="2.4" fill="#1f2937"/>
      <rect x="18" y="78" width="8" height="6" fill="url(#kgSteel)"/><rect x="236" y="78" width="8" height="6" fill="url(#kgSteel)"/>
      <path d="M6 4 L256 4 L262 12 L0 12 Z" fill="url(#kgAluTop)" stroke="#9ca3af" stroke-width=".6"/>
      <ellipse cx="131" cy="6" rx="34" ry="4.5" fill="url(#kgSteel)" stroke="#6b7280" stroke-width=".5"/>
      <rect x="0" y="12" width="262" height="68" rx="5" fill="url(#kgAlu)" stroke="#9ca3af" stroke-width=".8"/>
      <rect x="6" y="16" width="250" height="60" rx="3" fill="url(#kgPanel)" stroke="#c4c9d0" stroke-width=".6"/>
      <rect x="11" y="20" width="62" height="25" rx="2" fill="#0f172a"/>
      <rect x="13" y="22" width="58" height="21" rx="1" fill="url(#kgLcd)"/>
      <text x="42" y="28" font-size="4.6" fill="#e0f2fe" text-anchor="middle" font-family="JetBrains Mono, monospace">KYMOGRAPH DRUM</text>
      <line x1="16" x2="68" y1="29.6" y2="29.6" stroke="#bfdbfe" stroke-width=".35"/>
      <text id="kymoSpd" x="16" y="35" font-size="4" fill="#e0f2fe" font-family="JetBrains Mono, monospace">SPEED: ---</text>
      <text id="drumLabel" x="16" y="40.5" font-size="4" fill="#e0f2fe" font-family="JetBrains Mono, monospace">STATUS: STOPPED</text>
      <text x="17" y="50.5" font-size="3.3" fill="#374151" font-weight="700">DIGITAL CONTROL</text>
      <rect x="12" y="52" width="42" height="24" rx="2" fill="none" stroke="#6b7280" stroke-width=".5"/>
      ${key(14, 54, 'MODE')}${key(27.5, 54, '▲')}${key(41, 54, 'RUN', 'switch')}
      ${key(14, 66, 'SYNC')}${key(27.5, 66, '▼')}${key(41, 66, 'STOP', 'switch')}
      <text x="65" y="50.5" font-size="3.3" fill="#374151" font-weight="700" text-anchor="middle">SPEED</text>
      <g class="hot" data-act="speed"><rect x="58" y="52" width="14" height="24" rx="2" fill="none" stroke="#6b7280" stroke-width=".5"/>
        <rect x="60" y="54" width="10" height="8" rx="1.6" fill="url(#kgKey)"/><text x="65" y="60.2" font-size="6" fill="#f9fafb" text-anchor="middle">+</text>
        <rect x="60" y="66" width="10" height="8" rx="1.6" fill="url(#kgKey)"/><text x="65" y="72.2" font-size="6" fill="#f9fafb" text-anchor="middle">−</text></g>
      <text x="150" y="25" font-size="5.2" fill="#1f2937" font-weight="800" text-anchor="middle">DIGITAL KYMOGRAPH</text>
      <circle id="kymoPwr" cx="86" cy="32" r="1.6" fill="#4b5563"/><text x="90" y="33.3" font-size="3.4" fill="#374151">POWER</text>
      <circle id="drumHalo" cx="86" cy="38" r="3.2" fill="#22c55e" opacity="0"/><circle id="drumLed" cx="86" cy="38" r="1.6" fill="#4b5563"/><text x="90" y="39.3" font-size="3.4" fill="#374151">RUN</text>
      <circle cx="86" cy="44" r="1.6" fill="#4b5563"/><text x="90" y="45.3" font-size="3.4" fill="#374151">SYNC</text>
      <text x="196" y="31" font-size="3.4" fill="#374151" font-weight="700" text-anchor="middle">STIMULATION</text>
      ${[188, 204].map(x => `<circle cx="${x}" cy="38" r="4.2" fill="url(#kgSteel)" stroke="#6b7280" stroke-width=".5"/><circle cx="${x}" cy="38" r="1.8" fill="#1f2937"/>`).join('')}
      <path d="M188 43 L188 46 L204 46 L204 43 M196 46 L196 48 M193.5 48 L198.5 48" fill="none" stroke="#374151" stroke-width=".4"/>
      <text x="128" y="52" font-size="3.3" fill="#374151" font-weight="700" text-anchor="middle">SPEED CONTROL</text>
      <g class="hot" data-act="speed" transform="translate(128 64)">${ticks}<circle r="9.5" fill="url(#kgKnob)" stroke="#4b5563" stroke-width=".6"/><circle r="6.5" fill="none" stroke="#9ca3af" stroke-width=".4"/>
        <line id="kymoKnob" x1="0" y1="0" x2="0" y2="-8" stroke="#111827" stroke-width="1.2" stroke-linecap="round" transform="rotate(-135)"/>
        <text x="-12" y="15" font-size="3" fill="#374151">0</text><text x="9" y="15" font-size="3" fill="#374151">100</text></g>
      <rect x="164" y="66" width="12" height="6" rx="1" fill="url(#kgSteel)" stroke="#6b7280" stroke-width=".5"/><rect x="166" y="67.6" width="8" height="2.8" fill="#1f2937"/>
      <rect x="190" y="67" width="8" height="4" rx="1" fill="#374151"/>
      <text x="230" y="52" font-size="3.4" fill="#374151" font-weight="700" text-anchor="middle">POWER</text>
      <g class="hot" data-act="switch"><rect x="222" y="54" width="16" height="20" rx="2" fill="#111827"/>
        <rect id="swKnob" x="224.5" y="56.5" width="11" height="15" rx="1.4" fill="#b91c1c"/>
        <text id="swTxt" x="230" y="62.4" font-size="4.2" fill="#fee2e2" text-anchor="middle" font-weight="800">O</text></g>
    </g>
    <!-- drum (click: paper) -->
    <g class="hot" data-act="paper">
      <path d="${DRUM}" fill="url(#kgDrum)"/>
      <g clip-path="url(#${clip})">${scale}</g>
      <path id="paperBg" d="${DRUM}" fill="#111" opacity="0"/>
      <path id="paperSmoke" d="${DRUM}" filter="url(#smokeF)" opacity="0"/>
      <g clip-path="url(#${clip})"><g id="drumStripes">${stripes}</g><polyline id="drumTrace" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><g id="drumMarks"></g></g>
      <path d="${DRUM}" fill="url(#kgShade)"/>
      <path d="${DRUM}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1.2"/>
    </g>
    <ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${ry}" fill="#1f2228" stroke="#000" stroke-width=".8"/>
    <ellipse cx="${cx}" cy="${top}" rx="${w / 2 - 4}" ry="${ry - 1.5}" fill="#0b0c0f"/>
    <ellipse cx="${cx}" cy="${top}" rx="8" ry="2.2" fill="url(#kgSteel)"/>
  </g>`;
}

// Per-frame state of the control panel: speed (-1 none, 0 slow, 1 med, 2 fast; labels optional) and motor on/off
function labKymoPanel(sp, on, labels) {
  const knob = document.getElementById('kymoKnob');
  if (!knob) return;
  knob.setAttribute('transform', `rotate(${sp < 0 ? -135 : [-60, 0, 60][sp]})`);
  const L = labels || ['0.25 mm/s', '1.25 mm/s', '5.00 mm/s'];
  document.getElementById('kymoSpd').textContent = 'SPEED: ' + (sp < 0 ? '---' : L[sp]);
  document.getElementById('kymoPwr').setAttribute('fill', on ? '#84cc16' : '#4b5563');
  const sw = document.getElementById('swKnob'); sw.setAttribute('fill', on ? '#16a34a' : '#b91c1c');
  document.getElementById('swTxt').textContent = on ? 'I' : 'O';
}

// Per-frame state of the drum: run lamp, LCD status and the surface moving past the pen
function labDrumTick(running, neutral, travel) {
  const led = document.getElementById('drumLed');
  if (!led) return;
  led.setAttribute('fill', running ? '#22c55e' : '#4b5563');
  document.getElementById('drumHalo').setAttribute('opacity', running ? .35 : 0);
  document.getElementById('drumLabel').textContent = 'STATUS: ' + (running ? 'RUNNING' : neutral ? 'NO SPEED' : 'READY');
  if (!LAB_STILL) document.getElementById('drumStripes').setAttribute('transform', `translate(${(-(travel % 20)).toFixed(1)} 0)`);
}
// Animals drawn inside a cage (<g class="labCageIn" data-w="cage width"> in the cage's own coordinates) are kept clear
// of its walls: any animal whose body or tail would poke through the side of the tub is slid back inside. It runs on
// every redraw, so modules can place their animals loosely.
function labFitCages(root) {
  (root || document).querySelectorAll('g.labCageIn').forEach(g => {
    const w = +g.dataset.w, pad = +(g.dataset.pad || 10);
    if (!w) return;
    for (const c of g.children) {
      const t = c.getAttribute('transform') || '';
      if (c._lcfT === t) continue;
      let b; try { b = c.getBBox(); } catch (e) { continue; }
      if (!b || !b.width) continue;                          // not laid out yet (hidden tab): try again on the next redraw
      const cm = c.transform && c.transform.baseVal.consolidate(), m = cm ? cm.matrix : { a: 1, c: 0, e: 0 };
      const xs = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => m.a * x + m.c * y + m.e);
      const L = Math.min(...xs), R = Math.max(...xs);
      const dx = R - L > w - 2 * pad ? w / 2 - (L + R) / 2 : L < pad ? pad - L : R > w - pad ? w - pad - R : 0;
      const nt = Math.abs(dx) > 0.5 ? `translate(${dx.toFixed(1)} 0) ${t}` : t;
      if (nt !== t) c.setAttribute('transform', nt);
      c._lcfT = nt;
    }
  });
}
if (typeof MutationObserver === 'function' && typeof document !== 'undefined') {
  let labCageQ = false;
  const labCageRun = () => { labCageQ = false; labFitCages(); };
  const labCageObs = new MutationObserver(list => {
    if (labCageQ) return;
    for (const r of list) {
      const n = r.target;
      if (r.type === 'childList' ? r.addedNodes.length && n.closest && (n.closest('g.labCageIn') || n.querySelector && n.querySelector('g.labCageIn')) : n.parentNode && n.parentNode.classList && n.parentNode.classList.contains('labCageIn')) {
        labCageQ = true; queueMicrotask(labCageRun); return;
      }
    }
  });
  const labCageStart = () => labCageObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['transform'] });
  if (document.body) labCageStart(); else document.addEventListener('DOMContentLoaded', labCageStart);
  // a tab or station shown after drawing: lay out first, then fit
  document.addEventListener('click', () => setTimeout(labFitCages, 0), true);
  window.addEventListener('load', () => labFitCages());
}
