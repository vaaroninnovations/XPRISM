// XPRISM workbench: the experiment bench for the worksheet modules.
// Loaded after worksheet.js. Where a module gives CONFIG.bench, its protocol is no longer a list of
// buttons: the apparatus stands on a laboratory bench, and the student clicks a piece of it to see
// what can be done there, then picks the action. The steps must still be done in order, the traps
// are still mistakes, and the lab clock moves on by the time each step takes. When the protocol is
// complete the readings go into the notebook parts exactly as before.
//
// Needs lab-core.js, animal-art.js, invivo-art.js and worksheet.js. CONFIG.bench:
//   room                       the name on the door plate
//   clock: [h, m]              lab time at the start (default 09:00)
//   items: [{ id, name, art(st) -> {w, h, svg}, row?: 'shelf' }]
//                              st = { done, built, finished, did(k) } so art can change with progress
//   at: [[itemId, minutes], ...]   one per protocol step: where it is done and how long it takes
//   traps: [itemId, ...]           one per protocol trap: where the mistake is offered
// WB.* below draws the apparatus; each returns { w, h, svg } standing on its own bottom edge.
(function (global) {
  'use strict';

  const f2 = v => (Math.round(v * 100) / 100).toString();
  const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const shadow = (cx, y, rx) => (typeof ivShadow === 'function' ? ivShadow(cx, y, rx) : '');
  const T = (x, y, t, o = {}) => `<text x="${f2(x)}" y="${f2(y)}" font-size="${o.fs ?? 8}" fill="${o.fill ?? '#1e293b'}" text-anchor="${o.a ?? 'middle'}"${o.mono ? ' font-family="JetBrains Mono, monospace"' : ''}${o.w ? ` font-weight="${o.w}"` : ''}>${esc(t)}</text>`;
  // split a label into lines of about n characters
  const wrap = (t, n) => { const out = []; let cur = ''; String(t).split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; };
  const at = (a, dx, dy) => `<g transform="translate(${f2(dx)} ${f2(dy)})">${a.svg}</g>`;

  const WB_DEFS = `
    <linearGradient id="wbAmber" x1="0" x2="1"><stop offset="0" stop-color="#78350f" stop-opacity=".92"/><stop offset=".25" stop-color="#d97706" stop-opacity=".7"/><stop offset=".6" stop-color="#b45309" stop-opacity=".78"/><stop offset="1" stop-color="#451a03" stop-opacity=".95"/></linearGradient>
    <linearGradient id="wbBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset=".6" stop-color="#cbd5e1"/><stop offset="1" stop-color="#94a3b8"/></linearGradient>
    <linearGradient id="wbDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#475569"/><stop offset=".5" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/></linearGradient>
    <linearGradient id="wbWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dd3fc" stop-opacity=".75"/><stop offset="1" stop-color="#0369a1" stop-opacity=".8"/></linearGradient>
    <linearGradient id="wbWax" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57534e"/><stop offset="1" stop-color="#292524"/></linearGradient>
    <linearGradient id="wbScreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2a3d"/><stop offset="1" stop-color="#06131d"/></linearGradient>
    <linearGradient id="wbPerspex" x1="0" x2="1"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".28"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".1"/><stop offset="1" stop-color="#bae6fd" stop-opacity=".32"/></linearGradient>
    <linearGradient id="wbPad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#c2410c"/></linearGradient>
    <linearGradient id="wbFoam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>`;

  // ---------------------------------------------------------------- apparatus
  const WB = {};

  // a polycarbonate cage with animals
  WB.cage = (o = {}) => { const w = o.w ?? 190, h = o.h ?? 128; return { w: w + 12, h: h + 4, svg: typeof cageBody === 'function' ? cageBody({ x: 6, y: 0, w, h, kind: o.kind || 'rat', n: o.n ?? 3, life: o.life, state: o.state }) : '' }; };

  // a top-pan balance; o.kind puts an animal in the container, o.analytical gives a draft shield
  WB.balance = (o = {}) => {
    const g = o.g == null ? (o.analytical ? '0.000' : '0.0') : (+o.g).toFixed(o.dp ?? (o.analytical ? 3 : 1));
    let s = `${shadow(95, 130, 88)}
      <rect x="5" y="72" width="180" height="56" rx="8" fill="url(#ivPlastic)" stroke="#94a3b8"/>
      <rect x="15" y="100" width="160" height="24" rx="4" fill="#1f2937"/><rect x="23" y="104" width="90" height="16" rx="2" fill="url(#ivLcd)"/>
      ${T(109, 117, g, { fs: 12, a: 'end', fill: '#1f2d14', mono: true })}${T(121, 117, 'g', { fs: 7.5, fill: '#cbd5e1', w: 700 })}
      <circle cx="142" cy="112" r="6.5" fill="#dc2626"/>${T(142, 114.5, 'TARE', { fs: 4.4, fill: '#fff', w: 700 })}
      <circle cx="162" cy="112" r="6.5" fill="#475569"/>${T(162, 114.5, 'ON', { fs: 5, fill: '#fff', w: 700 })}
      <rect x="32" y="66" width="126" height="8" rx="2" fill="url(#ivSteelH)"/>`;
    if (o.analytical) s += `<rect x="38" y="4" width="114" height="64" rx="3" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width="1.2"/><line x1="44" y1="10" x2="44" y2="62" stroke="#fff" stroke-width="2" opacity=".35"/>
      <ellipse cx="95" cy="62" rx="26" ry="4" fill="#94a3b8"/>${o.sac ? `<ellipse cx="95" cy="56" rx="17" ry="6" fill="#f9a8d4" stroke="#be185d" stroke-width=".8"/>` : ''}`;
    else if (o.kind === 'rabbit') s += `<rect x="30" y="58" width="130" height="10" rx="3" fill="url(#ivSteelH)"/>${o.g != null && typeof realRabbitHead === 'function' ? `<g transform="translate(95 14) scale(.1)">${realRabbitHead({ body: true })}</g>` : ''}`;
    // the animal is on the balance only while it is being weighed
    else if (o.kind) s += `<path d="M40 6 L150 6 L142 66 L48 66 Z" fill="#0b1220" opacity=".3"/>${o.g != null && typeof animalAt === 'function' ? animalAt(o.kind, 95, 44, o.kind === 'mouse' ? 56 : 80, { top: true }) : ''}<path d="M40 6 L150 6 L142 66 L48 66 Z" fill="url(#ivTub)" stroke="#e2e8f0" stroke-width="1.4"/>`;
    else s += `<ellipse cx="95" cy="64" rx="54" ry="5" fill="url(#ivSteelH)"/>`;
    return { w: 190, h: 132, svg: s };
  };

  // a bench instrument with an LCD; rows = [[label, value, unit]]; o.leads draws ear-clip leads,
  // o.column a plethysmometer column, o.knobs a pair of knobs
  WB.meter = (o = {}) => {
    const rows = o.rows && o.rows.length ? o.rows : [['', '- - -', '']];
    const W = o.w ?? 210, rh = 19, lcdH = rows.length * rh + 10, H = 34 + lcdH + 10, kn = o.knobs ? 40 : 0;
    const col = o.column ? 56 : 0, top = o.column ? 70 : 0;
    let s = `${shadow((W + col) / 2, H + top, (W + col) / 2 - 6)}<g transform="translate(${col} ${top})">
      <rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="url(#ivPlastic)" stroke="#94a3b8"/>
      <rect x="0" y="0" width="${W}" height="15" rx="8" fill="#e2e8f0" opacity=".75"/>${T(10, 11, o.title || 'READOUT', { fs: 7, a: 'start', fill: '#475569', mono: true })}
      <circle cx="${W - 12}" cy="8" r="3.2" fill="${o.on === false ? '#64748b' : '#4ade80'}"/>
      <rect x="10" y="22" width="${W - 20 - kn}" height="${lcdH}" rx="4" fill="url(#ivLcd)" stroke="#64748b" stroke-width=".9"/>`;
    rows.forEach((r, i) => {
      const y = 36 + i * rh;
      s += T(18, y, r[0], { fs: 8.5, a: 'start', fill: '#33432a' }) + T(W - 46 - kn, y + 1, r[1], { fs: 12, a: 'end', fill: '#16220f', mono: true }) + T(W - 42 - kn, y + 1, r[2] || '', { fs: 7.5, a: 'start', fill: '#44573a', mono: true });
    });
    if (o.knobs) s += `<circle cx="${W - 28}" cy="34" r="9" fill="url(#wbDark)" stroke="#0f172a"/><line x1="${W - 28}" y1="34" x2="${W - 28}" y2="26" stroke="#e2e8f0" stroke-width="1.6"/>
      <circle cx="${W - 28}" cy="${H - 18}" r="7" fill="#dc2626" stroke="#7f1d1d"/>`;
    s += '</g>';
    if (o.leads) s += `<path d="M${col + W - 4} ${top + H - 14} C${col + W + 30} ${top + H - 4} ${col + W + 26} ${top + H - 44} ${col + W + 44} ${top + H - 40}" fill="none" stroke="#dc2626" stroke-width="2"/>
      <path d="M${col + W - 4} ${top + H - 8} C${col + W + 34} ${top + H + 2} ${col + W + 34} ${top + H - 24} ${col + W + 50} ${top + H - 22}" fill="none" stroke="#111827" stroke-width="2"/>
      <rect x="${col + W + 40}" y="${top + H - 46}" width="12" height="9" rx="2" fill="url(#ivSteel)"/><rect x="${col + W + 46}" y="${top + H - 28}" width="12" height="9" rx="2" fill="url(#ivSteel)"/>`;
    if (o.column) s += `<rect x="16" y="6" width="22" height="${top + 20}" rx="4" fill="url(#ivGlass)" stroke="#e2e8f0"/><rect x="18" y="${top * 0.45}" width="18" height="${top * 0.55 + 22}" rx="3" fill="url(#ivSaline)"/>
      <rect x="8" y="${top + 24}" width="38" height="${H - 24}" rx="4" fill="url(#ivPlastic)" stroke="#94a3b8"/><rect x="12" y="${top + 28}" width="30" height="16" rx="3" fill="url(#ivSaline)" stroke="#e2e8f0"/>
      <path d="M38 ${top + 32} C48 ${top + 30} 52 ${top + 34} ${col} ${top + 30}" fill="none" stroke="#94a3b8" stroke-width="2"/>`;
    return { w: W + col + (o.leads ? 60 : 0), h: H + top, svg: s };
  };

  // a reagent bottle; o.amber for brown glass, o.wash for a squeeze wash bottle, o.fill 0..1
  WB.bottle = (o = {}) => {
    const w = o.w ?? 50, h = o.h ?? 92, neck = o.wash ? 10 : 15, by = neck + 6, bh = h - by, fill = o.fill ?? 0.7;
    const liq = o.color || '#bfdbfe', ly = by + bh * (1 - fill);
    const lines = wrap(o.label || '', Math.max(6, Math.round(w / 5.2))).slice(0, 3);
    let s = `${shadow(w / 2, h, w / 2 + 4)}`;
    if (o.wash) s += `<path d="M${w / 2} 4 L${w / 2} -10 Q${w / 2} -18 ${w / 2 + 10} -20 L${w / 2 + 26} -26" fill="none" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>`;
    s += `<rect x="${w / 2 - 9}" y="4" width="18" height="${neck + 4}" rx="2" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width=".8"/>
      <rect x="${w / 2 - 10.5}" y="0" width="21" height="9" rx="2" fill="${o.cap || '#1e3a8a'}"/>
      <rect x="1.5" y="${f2(Math.max(ly, by + 6))}" width="${w - 3}" height="${f2(h - Math.max(ly, by + 6) - 1.5)}" rx="6" fill="${liq}" opacity=".85"/>
      <path d="M1 ${by + 10} Q1 ${by} 12 ${by} L${w - 12} ${by} Q${w - 1} ${by} ${w - 1} ${by + 10} L${w - 1} ${h - 6} Q${w - 1} ${h} ${w - 7} ${h} L7 ${h} Q1 ${h} 1 ${h - 6} Z" fill="${o.amber ? 'url(#wbAmber)' : o.wash ? 'url(#ivTub)' : 'url(#ivGlass)'}" stroke="#e2e8f0" stroke-width="1"/>
      <line x1="6" y1="${by + 8}" x2="6" y2="${h - 8}" stroke="#fff" stroke-width="2" opacity=".35"/>`;
    if (lines.length) {
      const lh = 8, lab = lines.length * lh + 6, y0 = by + (bh - lab) * 0.5;
      s += `<rect x="5" y="${f2(y0)}" width="${w - 10}" height="${lab}" rx="1.5" fill="#fffdf7" stroke="#d6d3d1" stroke-width=".6"/>`;
      lines.forEach((l, i) => { s += T(w / 2, y0 + 9 + i * lh, l, { fs: 6.4, fill: '#1c1917', w: 600 }); });
    }
    return { w, h, svg: s };
  };

  // a conical flask with liquid
  WB.flask = (o = {}) => {
    const w = o.w ?? 74, h = o.h ?? 96, nw = 18, fill = o.fill ?? 0.45, liq = o.color || '#bfdbfe';
    const body = `M${w / 2 - nw / 2} 2 L${w / 2 - nw / 2} ${h * 0.32} L2 ${h - 6} Q2 ${h} 8 ${h} L${w - 8} ${h} Q${w - 2} ${h} ${w - 2} ${h - 6} L${w / 2 + nw / 2} ${h * 0.32} L${w / 2 + nw / 2} 2 Z`;
    const ly = h - (h * 0.68) * fill, half = (y) => ((y - h * 0.32) / (h * 0.68 - 6)) * (w / 2 - nw / 2 - 2) + nw / 2;
    const lines = wrap(o.label || '', 13).slice(0, 2);
    let s = `${shadow(w / 2, h, w / 2 + 4)}<path d="M${f2(w / 2 - half(ly))} ${f2(ly)} L${f2(w / 2 + half(ly))} ${f2(ly)} L${w - 2} ${h - 6} Q${w - 2} ${h} ${w - 8} ${h} L8 ${h} Q2 ${h} 2 ${h - 6} Z" fill="${liq}" opacity=".85"/>
      <path d="${body}" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width="1.1"/><rect x="${w / 2 - nw / 2 - 2}" y="0" width="${nw + 4}" height="5" rx="2" fill="#e2e8f0" opacity=".7"/>`;
    lines.forEach((l, i) => { s += T(w / 2, h - 22 + i * 8, l, { fs: 6.5, fill: '#0f172a', w: 600 }); });
    return { w, h, svg: s };
  };

  // a steel tray of syringes, with vials beside it; o.gavage gives ball-tipped feeding needles
  WB.syringes = (o = {}) => {
    const n = o.n ?? 3, cols = o.colors || ['#7dd3fc', '#fca5a5', '#fde68a', '#c4b5fd', '#86efac'];
    const vials = o.vials || [], tw = 150, vw = vials.length * 28;
    let s = `${shadow((tw + vw) / 2, 82, (tw + vw) / 2)}<rect x="0" y="66" width="${tw}" height="14" rx="5" fill="url(#ivSteel)" stroke="#6b7280" stroke-width=".8"/><rect x="5" y="66" width="${tw - 10}" height="4" fill="#fff" opacity=".25"/>`;
    for (let i = 0; i < n; i++) {
      const y = 60 - i * 11, x = 50 + (i % 2) * 6;
      s += typeof syringeSVG === 'function' ? syringeSVG(x, y, 0.95, { fill: o.fill ?? 0.6, color: cols[i % cols.length] }) : '';
      if (o.gavage) s += `<circle cx="${f2(x - 40)}" cy="${y}" r="3" fill="url(#ivSteelH)" stroke="#6b7280" stroke-width=".6"/>`;
    }
    vials.forEach((v, i) => {
      const b = WB.bottle({ w: 24, h: 48, label: v.label ?? v, color: v.color || cols[i % cols.length], cap: v.cap || '#64748b', fill: 0.6 });
      s += at(b, tw + 4 + i * 28, 34);
    });
    return { w: tw + vw + 4, h: 82, svg: s };
  };

  // a glass observation jar with an animal in it
  WB.jar = (o = {}) => {
    const w = 84, h = 106, kind = o.kind || 'mouse';
    let s = `${shadow(w / 2, h, w / 2 + 2)}<rect x="4" y="16" width="${w - 8}" height="${h - 18}" rx="10" fill="#0b1220" opacity=".35"/>
      <ellipse cx="${w / 2}" cy="${h - 8}" rx="${w / 2 - 8}" ry="5" fill="url(#ivBedding)" opacity=".8"/>`;
    if (typeof animalAt === 'function') s += animalAt(kind, w / 2, h - 18, kind === 'mouse' ? 44 : 60, { flip: !!o.flip });
    if (o.state === 'writhe') s += `<path d="M${w / 2 - 14} ${h - 46} q8 -10 17 0" fill="none" stroke="#fb7185" stroke-width="2" stroke-linecap="round"/>`;
    s += `<rect x="4" y="16" width="${w - 8}" height="${h - 18}" rx="10" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width="1.2"/>
      <line x1="11" y1="24" x2="11" y2="${h - 12}" stroke="#fff" stroke-width="2.2" opacity=".35"/>
      <rect x="0" y="8" width="${w}" height="10" rx="3" fill="url(#ivSteelH)" stroke="#6b7280" stroke-width=".7"/>`;
    for (let x = 6; x < w - 4; x += 6) s += `<line x1="${x}" y1="9" x2="${x}" y2="17" stroke="#6b7280" stroke-width=".8"/>`;
    return { w, h, svg: s };
  };
  WB.jars = (n = 3, o = {}) => WB.row(Array.from({ length: n }, (_, i) => WB.jar({ ...o, flip: i % 2 === 1 })), 6);

  // a digital timer / stopwatch
  WB.timer = (o = {}) => {
    const t = o.text || '00:00';
    return { w: 84, h: 62, svg: `${shadow(42, 62, 40)}<rect x="2" y="8" width="80" height="54" rx="9" fill="url(#ivPlastic)" stroke="#94a3b8"/>
      <rect x="10" y="16" width="64" height="24" rx="3" fill="url(#ivLcd)" stroke="#64748b" stroke-width=".8"/>${T(42, 34, t, { fs: 15, fill: '#16220f', mono: true })}
      <rect x="12" y="46" width="18" height="9" rx="3" fill="#16a34a"/><rect x="34" y="46" width="18" height="9" rx="3" fill="#dc2626"/><rect x="56" y="46" width="18" height="9" rx="3" fill="#475569"/>
      <rect x="34" y="2" width="16" height="7" rx="2" fill="#64748b"/>` };
  };

  // a clipboard with a sheet: o.lines of writing, or o.graph = 'line' | 'probit' | 'bars' | 'ecg'
  WB.clipboard = (o = {}) => {
    const w = o.w ?? 102, h = o.h ?? 132;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="0" y="8" width="${w}" height="${h - 8}" rx="5" fill="#7c5a36" stroke="#4b3621"/>
      <rect x="6" y="16" width="${w - 12}" height="${h - 22}" rx="1.5" fill="url(#ivPaper)" stroke="#d6cec2"/>
      <rect x="${w / 2 - 22}" y="4" width="44" height="16" rx="4" fill="url(#ivSteelH)" stroke="#6b7280"/>`;
    s += T(w / 2, 32, o.title || 'Lab notebook', { fs: 7, fill: '#44403c', w: 700 });
    if (o.graph) {
      const x0 = 16, y0 = 40, gw = w - 32, gh = h - 62;
      for (let i = 0; i <= 8; i++) s += `<line x1="${f2(x0 + gw * i / 8)}" y1="${y0}" x2="${f2(x0 + gw * i / 8)}" y2="${y0 + gh}" stroke="#86b7a6" stroke-width="${i % 4 ? .35 : .7}"/>`;
      for (let i = 0; i <= 8; i++) s += `<line x1="${x0}" y1="${f2(y0 + gh * i / 8)}" x2="${x0 + gw}" y2="${f2(y0 + gh * i / 8)}" stroke="#86b7a6" stroke-width="${i % 4 ? .35 : .7}"/>`;
      if (o.drawn !== false) {
        if (o.graph === 'bars') [0.7, 0.35, 0.5, 0.25].forEach((v, i) => { s += `<rect x="${f2(x0 + 6 + i * gw / 4.3)}" y="${f2(y0 + gh * (1 - v))}" width="${f2(gw / 6)}" height="${f2(gh * v)}" fill="#6366f1" opacity=".75"/>`; });
        else if (o.graph === 'ecg') { let d = `M${x0} ${y0 + gh * 0.6}`; for (let k = 0; k < 4; k++) { const b = x0 + k * gw / 4; d += ` L${f2(b + 6)} ${f2(y0 + gh * 0.6)} l2 -3 l2 3 l3 0 l1.5 2 l2 -${f2(gh * 0.45)} l2 ${f2(gh * 0.5)} l1.5 -${f2(gh * 0.05)} l5 0 q3 -6 6 0`; } s += `<path d="${d}" fill="none" stroke="#111827" stroke-width="1.1"/>`; }
        else {
          const pts = o.graph === 'probit' ? [[.1, .82], [.28, .66], [.46, .5], [.64, .38], [.82, .2]] : [[.08, .85], [.25, .38], [.45, .3], [.65, .5], [.88, .72]];
          s += `<path d="M${pts.map(p => `${f2(x0 + gw * p[0])} ${f2(y0 + gh * p[1])}`).join(' L')}" fill="none" stroke="#1d4ed8" stroke-width="1.2"/>`;
          pts.forEach(p => { s += `<circle cx="${f2(x0 + gw * p[0])}" cy="${f2(y0 + gh * p[1])}" r="1.8" fill="#1d4ed8"/>`; });
        }
      }
    } else {
      const n = o.lines ?? 8;
      for (let i = 0; i < n; i++) {
        const y = 44 + i * ((h - 58) / n);
        s += `<line x1="12" y1="${f2(y)}" x2="${w - 12}" y2="${f2(y)}" stroke="#ded5c7" stroke-width=".7"/>`;
        if (i < (o.written ?? 0)) s += `<path d="M14 ${f2(y - 2)} q6 -3 12 0 t12 0 t12 0 t${f2((w - 60) / 2)} 0" fill="none" stroke="#1e3a8a" stroke-width=".8" opacity=".75"/>`;
      }
    }
    return { w, h, svg: s };
  };

  WB.calculator = () => {
    let s = `${shadow(32, 96, 32)}<rect x="2" y="2" width="60" height="94" rx="7" fill="url(#wbDark)" stroke="#020617"/>
      <rect x="8" y="9" width="48" height="18" rx="2" fill="url(#ivLcd)"/>${T(52, 23, '3.142', { fs: 10, a: 'end', fill: '#16220f', mono: true })}`;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) s += `<rect x="${8 + c * 12.5}" y="${33 + r * 12}" width="10" height="9" rx="2" fill="${c === 3 ? '#f59e0b' : r === 0 ? '#64748b' : '#cbd5e1'}"/>`;
    return { w: 64, h: 98, svg: s };
  };

  // books lying in a stack, titles on the spines
  WB.books = (titles = ['Tables']) => {
    const cols = ['#1e3a8a', '#7f1d1d', '#14532d', '#713f12'];
    const n = titles.length, h = n * 17 + 4;
    let s = shadow(64, h, 62);
    titles.forEach((t, i) => {
      const y = h - (i + 1) * 17, x = 4 + (i % 2) * 6;
      s += `<rect x="${x}" y="${y}" width="118" height="16" rx="2" fill="${cols[i % cols.length]}" stroke="#0f172a" stroke-width=".6"/>
        <rect x="${x + 112}" y="${y + 1}" width="5" height="14" fill="#f5f5f4"/>${T(x + 56, y + 11, t, { fs: 7, fill: '#fde68a', w: 700 })}`;
    });
    return { w: 130, h, svg: s };
  };

  // a computer monitor and keyboard; o.chart = 'bars' | 'line' | 'scatter' | 'lb' | 'semilog'
  WB.computer = (o = {}) => {
    const w = 176, h = 146, sx = 12, sy = 12, sw = w - 24, sh = 84;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="${w / 2 - 6}" y="102" width="12" height="22" fill="url(#ivSteel)"/><rect x="${w / 2 - 30}" y="120" width="60" height="6" rx="2" fill="url(#ivSteelH)"/>
      <rect x="2" y="2" width="${w - 4}" height="104" rx="6" fill="#111827" stroke="#020617"/><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="2" fill="url(#wbScreen)"/>
      ${T(sx + 6, sy + 11, o.title || 'Analysis', { fs: 7, a: 'start', fill: '#7dd3fc', mono: true })}
      <line x1="${sx + 12}" y1="${sy + 18}" x2="${sx + 12}" y2="${sy + sh - 10}" stroke="#475569"/><line x1="${sx + 12}" y1="${sy + sh - 10}" x2="${sx + sw - 8}" y2="${sy + sh - 10}" stroke="#475569"/>`;
    const X = u => sx + 14 + (sw - 26) * u, Y = v => sy + sh - 12 - (sh - 34) * v;
    if (o.drawn !== false) {
      if (o.chart === 'bars') [0.85, 0.4, 0.55].forEach((v, i) => { s += `<rect x="${f2(X(0.08 + i * 0.32))}" y="${f2(Y(v))}" width="${f2((sw - 26) * 0.2)}" height="${f2(Y(0) - Y(v))}" fill="${['#94a3b8', '#38bdf8', '#a78bfa'][i]}"/><line x1="${f2(X(0.18 + i * 0.32))}" y1="${f2(Y(v + 0.1))}" x2="${f2(X(0.18 + i * 0.32))}" y2="${f2(Y(v))}" stroke="#e2e8f0"/>`; });
      else if (o.chart === 'lb') { s += `<path d="M${X(0)} ${Y(0.2)} L${X(1)} ${Y(0.55)}" stroke="#38bdf8" stroke-width="1.4"/><path d="M${X(0)} ${Y(0.2)} L${X(1)} ${Y(0.9)}" stroke="#f472b6" stroke-width="1.4"/>`; }
      else if (o.chart === 'semilog') { s += `<path d="M${X(0)} ${Y(0.9)} L${X(1)} ${Y(0.12)}" stroke="#38bdf8" stroke-width="1.4"/>`; [0, .2, .4, .6, .8, 1].forEach(u => { s += `<circle cx="${f2(X(u))}" cy="${f2(Y(0.9 - 0.78 * u + (u * 7 % 1 - 0.5) * 0.05))}" r="2" fill="#e2e8f0"/>`; }); }
      else { s += `<path d="M${X(0)} ${Y(0.08)} C${X(0.35)} ${Y(0.1)} ${X(0.45)} ${Y(0.9)} ${X(1)} ${Y(0.94)}" fill="none" stroke="#38bdf8" stroke-width="1.4"/>`; [0.05, 0.25, 0.42, 0.6, 0.8, 0.97].forEach(u => { const v = 0.08 + 0.86 / (1 + Math.exp(-(u - 0.45) * 11)); s += `<circle cx="${f2(X(u))}" cy="${f2(Y(v))}" r="2" fill="#e2e8f0"/>`; }); }
    }
    s += `<path d="M18 ${h - 14} L${w - 18} ${h - 14} L${w - 8} ${h - 2} L8 ${h - 2} Z" fill="#cbd5e1" stroke="#64748b" stroke-width=".8"/>`;
    for (let i = 0; i < 12; i++) s += `<rect x="${24 + i * 11}" y="${h - 11}" width="8" height="3" rx="1" fill="#64748b"/>`;
    return { w, h, svg: s };
  };

  WB.centrifuge = (o = {}) => {
    const w = 140, h = 94;
    return { w, h, svg: `${shadow(w / 2, h, w / 2)}<rect x="4" y="30" width="${w - 8}" height="${h - 30}" rx="10" fill="url(#wbBody)" stroke="#64748b"/>
      <path d="M14 34 Q${w / 2} -2 ${w - 14} 34 Z" fill="url(#wbBody)" stroke="#64748b"/><ellipse cx="${w / 2}" cy="22" rx="24" ry="6" fill="url(#ivGlass)" stroke="#94a3b8"/>
      <rect x="16" y="52" width="66" height="22" rx="3" fill="url(#ivLcd)" stroke="#64748b"/>${T(76, 67, o.rpm || '3000', { fs: 11, a: 'end', fill: '#16220f', mono: true })}${T(49, 78 + 6, 'rpm', { fs: 6, fill: '#475569' })}
      <circle cx="104" cy="62" r="9" fill="url(#wbDark)"/><circle cx="125" cy="62" r="5" fill="#16a34a"/>` };
  };

  // a thermostatic water bath with tubes in a rack; o.boil makes it bubble
  WB.waterBath = (o = {}) => {
    const w = 190, h = 100, n = o.tubes ?? 6;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="10" y="30" width="${w - 20}" height="20" fill="url(#wbWater)"/>`;
    for (let i = 0; i < n; i++) { const x = 30 + i * ((w - 60) / Math.max(1, n - 1)); s += `<rect x="${f2(x - 5)}" y="6" width="10" height="48" rx="5" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width=".8"/><rect x="${f2(x - 4)}" y="30" width="8" height="22" rx="4" fill="${o.color || '#fde68a'}" opacity=".85"/><rect x="${f2(x - 6)}" y="3" width="12" height="5" rx="2" fill="${o.cap || '#2563eb'}"/>`; }
    if (o.boil) for (let i = 0; i < 9; i++) s += `<circle cx="${18 + i * 19}" cy="${32 + (i % 3) * 3}" r="${1.5 + (i % 2)}" fill="#fff" opacity=".7"/>`;
    s += `<path d="M4 26 L${w - 4} 26 L${w - 8} ${h} L8 ${h} Z" fill="url(#ivSteel)" stroke="#6b7280"/><path d="M4 26 L${w - 4} 26 L${w - 4} 34 L4 34 Z" fill="#fff" opacity=".18"/>
      <rect x="20" y="${h - 36}" width="64" height="22" rx="3" fill="url(#ivLcd)" stroke="#475569"/>${T(78, h - 20, `${o.temp ?? 37}.0 °C`, { fs: 10.5, a: 'end', fill: '#16220f', mono: true })}
      <circle cx="${w - 40}" cy="${h - 25}" r="8" fill="url(#wbDark)"/><circle cx="${w - 20}" cy="${h - 25}" r="4" fill="${o.boil ? '#f97316' : '#16a34a'}"/>`;
    return { w, h, svg: s };
  };

  // an oven or incubator cabinet; o.co2 for a CO2 incubator, o.inside = 'glass' | 'plates'
  WB.oven = (o = {}) => {
    const w = 150, h = 160;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="2" y="2" width="${w - 4}" height="${h - 8}" rx="6" fill="url(#wbBody)" stroke="#64748b"/>
      <rect x="12" y="30" width="${w - 24}" height="${h - 52}" rx="4" fill="#0f172a" stroke="#475569"/>`;
    const ix = 18, iy = 36, iw = w - 36, ih = h - 64;
    s += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="${o.co2 ? '#1e293b' : '#3b1d0a'}"/><line x1="${ix}" y1="${iy + ih / 2}" x2="${ix + iw}" y2="${iy + ih / 2}" stroke="#94a3b8" stroke-width="1.5"/>`;
    if (o.inside === 'plates') for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) s += `<rect x="${ix + 8 + i * 52}" y="${iy + ih / 2 * (r + 1) - 12}" width="44" height="10" rx="2" fill="#fbcfe8" stroke="#f9a8d4"/>`;
    else for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) s += `<rect x="${ix + 10 + i * 34}" y="${iy + ih / 2 * (r + 1) - 26}" width="20" height="24" rx="2" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width=".7"/><rect x="${ix + 9 + i * 34}" y="${iy + ih / 2 * (r + 1) - 28}" width="22" height="4" fill="#d6d3d1"/>`;
    s += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="url(#ivGlass)" opacity=".5"/>
      <rect x="14" y="8" width="64" height="16" rx="2" fill="url(#ivLcd)" stroke="#64748b"/>${T(74, 20, o.co2 ? `${o.temp ?? 37}.0°C 5%CO₂` : `${o.temp ?? 250} °C`, { fs: o.co2 ? 7 : 10, a: 'end', fill: '#16220f', mono: true })}
      <circle cx="${w - 34}" cy="16" r="6" fill="url(#wbDark)"/><circle cx="${w - 16}" cy="16" r="4" fill="${o.co2 ? '#16a34a' : '#f97316'}"/>
      <rect x="${w - 12}" y="60" width="5" height="40" rx="2" fill="url(#ivSteel)"/><rect x="10" y="${h - 8}" width="10" height="6" fill="#334155"/><rect x="${w - 20}" y="${h - 8}" width="10" height="6" fill="#334155"/>`;
    return { w, h, svg: s };
  };

  WB.microscope = () => {
    const w = 104, h = 156;
    return { w, h, svg: `${shadow(52, h, 48)}<path d="M14 ${h - 4} L90 ${h - 4} L84 ${h - 18} L20 ${h - 18} Z" fill="url(#wbDark)"/>
      <path d="M70 ${h - 18} L70 60 Q70 30 48 26" fill="none" stroke="#1e293b" stroke-width="14" stroke-linecap="round"/>
      <rect x="18" y="86" width="60" height="8" rx="2" fill="url(#wbDark)"/><rect x="30" y="80" width="34" height="5" fill="#e0f2fe" stroke="#94a3b8" stroke-width=".6"/><rect x="40" y="81" width="12" height="3" fill="#a855f7" opacity=".7"/>
      <rect x="36" y="${h - 50}" width="18" height="8" rx="3" fill="#fef3c7" opacity=".7"/>
      <rect x="36" y="40" width="18" height="30" rx="3" fill="url(#wbBody)" stroke="#475569"/><rect x="38" y="68" width="6" height="10" fill="url(#ivSteel)"/><rect x="46" y="68" width="6" height="12" fill="url(#ivSteel)"/>
      <path d="M38 40 L28 8 L40 4 L48 36 Z" fill="url(#wbBody)" stroke="#475569"/><rect x="25" y="0" width="16" height="8" rx="2" fill="#1e293b"/>
      <circle cx="78" cy="${h - 40}" r="7" fill="#475569"/><circle cx="78" cy="${h - 40}" r="3" fill="#94a3b8"/>` };
  };

  // a microplate reader with its drawer out
  WB.reader = (o = {}) => {
    const w = 206, h = 92;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="2" y="12" width="${w - 4}" height="${h - 12}" rx="8" fill="url(#wbBody)" stroke="#64748b"/>
      <rect x="2" y="12" width="${w - 4}" height="16" rx="8" fill="#e2e8f0"/>${T(12, 24, o.title || 'MICROPLATE READER', { fs: 6.5, a: 'start', fill: '#475569', mono: true })}
      <rect x="18" y="48" width="104" height="10" fill="#0f172a"/><path d="M8 56 L130 56 L136 66 L2 66 Z" fill="#94a3b8" stroke="#475569" stroke-width=".7"/>`;
    for (let i = 0; i < 12; i++) s += `<circle cx="${16 + i * 9.6}" cy="61" r="2.6" fill="${o.wells || '#cbd5e1'}" stroke="#64748b" stroke-width=".4"/>`;
    s += `<rect x="142" y="36" width="54" height="24" rx="3" fill="url(#ivLcd)" stroke="#64748b"/>${T(190, 52, `${o.nm ?? '---'} nm`, { fs: 9.5, a: 'end', fill: '#16220f', mono: true })}
      <rect x="146" y="66" width="12" height="8" rx="2" fill="#16a34a"/><rect x="162" y="66" width="12" height="8" rx="2" fill="#475569"/><rect x="178" y="66" width="12" height="8" rx="2" fill="#475569"/>`;
    return { w, h, svg: s };
  };

  // a UV-visible spectrophotometer with the cuvette lid
  WB.spectro = (o = {}) => {
    const w = 206, h = 96;
    return { w, h, svg: `${shadow(w / 2, h, w / 2)}<path d="M2 ${h} L2 34 L40 14 L${w - 2} 14 L${w - 2} ${h} Z" fill="url(#wbBody)" stroke="#64748b"/>
      <rect x="54" y="18" width="70" height="16" rx="3" fill="#475569"/><rect x="80" y="8" width="14" height="14" fill="url(#ivGlass)" stroke="#e2e8f0"/><rect x="82" y="14" width="10" height="8" fill="${o.color || '#fde047'}" opacity=".8"/>
      ${T(14, 52, o.title || 'UV-VIS SPECTROPHOTOMETER', { fs: 6.2, a: 'start', fill: '#475569', mono: true })}
      <rect x="14" y="58" width="92" height="28" rx="3" fill="url(#ivLcd)" stroke="#64748b"/>${T(100, 70, `${o.nm ?? '---'} nm`, { fs: 9, a: 'end', fill: '#16220f', mono: true })}${T(100, 82, `A ${o.abs ?? '0.000'}`, { fs: 9, a: 'end', fill: '#16220f', mono: true })}
      <rect x="120" y="58" width="72" height="28" rx="3" fill="#cbd5e1"/>${[0, 1, 2, 3].map(i => `<rect x="${126 + (i % 2) * 32}" y="${62 + Math.floor(i / 2) * 12}" width="26" height="8" rx="2" fill="#64748b"/>`).join('')}` };
  };

  // a 96-well plate in perspective; o.color fills the wells, o.cols how many columns are filled
  WB.plate = (o = {}) => {
    const w = 160, h = 66, cols = o.cols ?? 12, rows = 8;
    let s = `${shadow(w / 2, h, w / 2)}<path d="M18 4 L${w - 18} 4 L${w - 2} ${h - 10} L2 ${h - 10} Z" fill="#f8fafc" stroke="#94a3b8"/><path d="M2 ${h - 10} L${w - 2} ${h - 10} L${w - 2} ${h - 2} L2 ${h - 2} Z" fill="#cbd5e1" stroke="#94a3b8"/>`;
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows, y = 8 + t * (h - 22), x0 = 18 - 16 * t + 6, x1 = w - 18 + 16 * t - 6;
      for (let c = 0; c < 12; c++) {
        const x = x0 + (x1 - x0) * (c + 0.5) / 12, filled = c < cols && o.color;
        const fillc = filled ? (Array.isArray(o.color) ? o.color[c % o.color.length] : o.color) : '#e2e8f0';
        s += `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(3.6 + t * 1.2)}" ry="${f2(2.2 + t * 0.8)}" fill="${fillc}" stroke="#94a3b8" stroke-width=".4"/>`;
      }
    }
    return { w, h, svg: s };
  };

  // a rack of test tubes; o.colors per tube
  WB.tubeRack = (o = {}) => {
    const n = o.n ?? 6, w = 20 + n * 17, h = 96, cols = o.colors || ['#fde68a'];
    let s = `${shadow(w / 2, h, w / 2)}<rect x="2" y="${h - 8}" width="${w - 4}" height="6" rx="2" fill="#475569"/><rect x="6" y="${h - 60}" width="4" height="54" fill="#64748b"/><rect x="${w - 10}" y="${h - 60}" width="4" height="54" fill="#64748b"/>`;
    for (let i = 0; i < n; i++) {
      const x = 12 + i * 17, c = cols[i % cols.length], f = o.fill ?? 0.5;
      s += `<rect x="${x}" y="6" width="11" height="${h - 16}" rx="5.5" fill="#0b1220" opacity=".2"/>`;
      if (c) s += `<rect x="${x + 1}" y="${f2(6 + (h - 16) * (1 - f))}" width="9" height="${f2((h - 16) * f - 1)}" rx="4.5" fill="${c}" opacity=".85"/>`;
      s += `<rect x="${x}" y="6" width="11" height="${h - 16}" rx="5.5" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width=".8"/>${o.caps ? `<rect x="${x - 1}" y="2" width="13" height="6" rx="2" fill="${o.caps}"/>` : ''}`;
    }
    s += `<rect x="2" y="${h - 62}" width="${w - 4}" height="7" rx="2" fill="#94a3b8" opacity=".9"/>`;
    return { w, h, svg: s };
  };

  // a micropipette in its stand
  WB.pipette = () => {
    const w = 60, h = 152;
    return { w, h, svg: `${shadow(30, h, 28)}<rect x="6" y="${h - 10}" width="48" height="8" rx="3" fill="#475569"/><rect x="42" y="10" width="5" height="${h - 18}" fill="url(#ivSteel)"/>
      <rect x="18" y="14" width="18" height="70" rx="6" fill="#e2e8f0" stroke="#64748b"/><rect x="20" y="40" width="14" height="14" rx="2" fill="url(#ivLcd)"/>${T(27, 50, '200', { fs: 6, fill: '#16220f', mono: true })}
      <rect x="23" y="2" width="8" height="14" rx="3" fill="#2563eb"/><path d="M22 84 L32 84 L29 112 L25 112 Z" fill="#cbd5e1"/><path d="M25 112 L29 112 L27.6 132 L26.4 132 Z" fill="#fde68a" stroke="#ca8a04" stroke-width=".5"/>
      <rect x="36" y="30" width="10" height="5" fill="#64748b"/>` };
  };

  // a polystyrene ice bucket with tubes standing in the ice
  WB.iceBucket = (o = {}) => {
    const w = 120, h = 70;
    let s = `${shadow(w / 2, h, w / 2)}`;
    for (let i = 0; i < (o.tubes ?? 5); i++) s += `<rect x="${24 + i * 16}" y="4" width="9" height="30" rx="4" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width=".7"/><rect x="23" y="2" width="11" height="5" rx="2" fill="${o.cap || '#7c3aed'}" transform="translate(${i * 16} 0)"/>`;
    s += `<path d="M4 22 L${w - 4} 22 L${w - 12} ${h} L12 ${h} Z" fill="url(#wbFoam)" stroke="#cbd5e1"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="${10 + i * 11}" y="${18 + (i % 2) * 2}" width="10" height="7" rx="2" fill="#e0f2fe" stroke="#bae6fd" transform="rotate(${(i % 3 - 1) * 12} ${15 + i * 11} 21)"/>`;
    return { w, h, svg: s };
  };

  // metabolism cages: wire cage, funnel, separating cone and graduated cylinder; o.ml = [mL...]
  WB.metabCages = (o = {}) => {
    const n = o.n ?? 3, cw = 74, w = n * cw + 6, h = 228, max = o.max ?? 12;
    let s = shadow(w / 2, h, w / 2);
    for (let i = 0; i < n; i++) {
      const x = 4 + i * cw, cx = x + cw / 2 - 3;
      s += `<rect x="${x + 6}" y="104" width="3" height="${h - 106}" fill="url(#ivSteel)"/><rect x="${x + cw - 15}" y="104" width="3" height="${h - 106}" fill="url(#ivSteel)"/>
        <ellipse cx="${cx}" cy="96" rx="30" ry="6" fill="#475569"/>`;
      if (typeof animalAt === 'function') s += animalAt('rat', cx, 82, 50, { flip: i % 2 === 1 });
      s += `<rect x="${cx - 30}" y="14" width="60" height="82" rx="4" fill="url(#ivGlass)" opacity=".55"/>`;
      for (let k = 0; k <= 10; k++) s += `<line x1="${cx - 30 + k * 6}" y1="16" x2="${cx - 30 + k * 6}" y2="96" stroke="#cbd5e1" stroke-width=".7" opacity=".7"/>`;
      s += `<ellipse cx="${cx}" cy="14" rx="32" ry="6" fill="url(#ivSteelH)" stroke="#6b7280"/>
        <path d="M${cx - 30} 100 L${cx + 30} 100 L${cx + 4} 128 L${cx - 4} 128 Z" fill="url(#ivSteelH)" stroke="#6b7280" stroke-width=".8"/><rect x="${cx - 2}" y="128" width="4" height="14" fill="url(#ivSteel)"/>`;
      const ml = (o.ml || [])[i] ?? 0, ch = 70, fill = Math.max(0, Math.min(1, ml / max));
      s += `<rect x="${cx - 9}" y="${h - ch - 12}" width="18" height="${ch}" rx="2" fill="#0b1220" opacity=".3"/>`;
      if (fill > 0) s += `<rect x="${cx - 8}" y="${f2(h - 12 - ch * fill)}" width="16" height="${f2(ch * fill)}" fill="url(#ivUrine)"/>`;
      s += `<rect x="${cx - 9}" y="${h - ch - 12}" width="18" height="${ch}" rx="2" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width=".9"/><rect x="${cx - 13}" y="${h - 12}" width="26" height="6" rx="2" fill="url(#ivSteel)"/>`;
      for (let k = 1; k < 7; k++) s += `<line x1="${cx + 3}" y1="${h - 12 - ch * k / 7}" x2="${cx + 8}" y2="${h - 12 - ch * k / 7}" stroke="#e2e8f0" stroke-width=".7"/>`;
      if (o.food) s += `<rect x="${cx - 16}" y="88" width="12" height="7" rx="2" fill="#a16207"/>`;
    }
    return { w, h, svg: s };
  };

  // a rabbit in a perspex restrainer, head out of the neck stock; o.probe = 'rectal' | 'ear'
  // The photograph of the acrylic restrainer (assets/img/apparatus, 1050 x 600), its dark studio
  // backdrop feathered into the room. Drawn in the plate's own units: the thermometer's LCD is
  // redrawn with the run's temperature, and the marginal ear vein is marked for blood sampling.
  WB.restrainer = (o = {}) => {
    // rabbit-restrainer-cut.webp is the plate lifted off its studio grey by
    // tools/animal-photos/cut_restrainer.py: the clear panels are kept as dark glass, so the
    // wall and bench edge do not run through the box, and it carries its own contact shadow
    const PW = 1050, PH = 600, w = 330, h = Math.round(w * PH / PW);
    const t = String(o.temp ?? '38.9');
    let s = `<defs><linearGradient id="wbRbLcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565848"/><stop offset=".45" stop-color="#4e5044"/><stop offset="1" stop-color="#3e4038"/></linearGradient></defs>
      ${shadow(w * 0.53, h - 2, w * 0.36)}
      <svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 ${PW} ${PH}">
        <image href="../assets/img/apparatus/rabbit-restrainer-cut.webp" width="${PW}" height="${PH}" preserveAspectRatio="none"/>`;
    // the thermometer always shows something; before the probe is in, it reads dashes
    s += `<rect x="936" y="381" width="78" height="46" fill="url(#wbRbLcd)"/>
        <text x="951" y="417" font-size="44" font-weight="700" fill="#17180f" textLength="49" lengthAdjust="spacingAndGlyphs" font-family="JetBrains Mono, monospace">${esc(t)}</text>
        <text x="1002" y="417" font-size="12" font-weight="700" fill="#17180f" font-family="JetBrains Mono, monospace">°C</text>`;
    if (o.probe === 'ear') s += `<path d="M293 152 C310 128 321 110 332 92" fill="none" stroke="#fb7185" stroke-width="5" opacity=".95"/><circle cx="293" cy="152" r="9" fill="#fb7185"/>`;
    s += '</svg>';
    return { w, h, svg: s };
  };

  // a wire pen with a rabbit sitting in it
  WB.rabbitPen = (o = {}) => {
    const w = 170, h = 120;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="4" y="10" width="${w - 8}" height="${h - 14}" rx="3" fill="#0b1220" opacity=".4"/><rect x="8" y="${h - 22}" width="${w - 16}" height="16" fill="url(#ivBedding)"/>`;
    if (typeof realRabbitHead === 'function') s += `<g transform="translate(${w / 2} ${h - 46}) scale(.12)">${realRabbitHead({ body: true })}</g>`;
    for (let x = 8; x < w - 4; x += 8) s += `<line x1="${x}" y1="10" x2="${x}" y2="${h - 4}" stroke="#cbd5e1" stroke-width=".9" opacity=".75"/>`;
    for (let y = 12; y < h; y += 14) s += `<line x1="4" y1="${y}" x2="${w - 4}" y2="${y}" stroke="#cbd5e1" stroke-width=".9" opacity=".6"/>`;
    s += `<rect x="0" y="4" width="${w}" height="8" rx="2" fill="url(#ivSteelH)"/>${o.n > 1 ? T(w - 20, 26, `× ${o.n}`, { fs: 10, fill: '#fde68a', w: 700 }) : ''}`;
    return { w, h, svg: s };
  };

  // a wax dissection tray, with a frog (o.frog) or a rat on its back (o.rat), pins and instruments
  WB.dissection = (o = {}) => {
    const w = 190, h = 78;
    let s = `${shadow(w / 2, h, w / 2)}<path d="M20 8 L${w - 20} 8 L${w - 2} ${h - 8} L2 ${h - 8} Z" fill="url(#wbWax)" stroke="#1c1917"/><path d="M2 ${h - 8} L${w - 2} ${h - 8} L${w - 2} ${h - 2} L2 ${h - 2} Z" fill="#44403c"/>`;
    if (o.frog && typeof realFrogBody === 'function') s += `<g transform="translate(${w / 2} ${h / 2 - 2}) scale(.34 .2) rotate(-90) translate(-500 -185)">${realFrogBody()}</g>`;
    if (o.rat && typeof animalAt === 'function') s += `<g transform="translate(${w / 2} ${h / 2 - 2}) scale(1 .62)">${animalAt('rat', 0, 0, 96, { top: true })}</g>`;
    [[34, 18], [w - 40, 18], [40, h - 20], [w - 44, h - 20]].forEach(p => { s += `<line x1="${p[0]}" y1="${p[1]}" x2="${p[0] + 2}" y2="${p[1] - 9}" stroke="#cbd5e1" stroke-width="1.2"/><circle cx="${p[0] + 2}" cy="${p[1] - 9}" r="2" fill="#ef4444"/>`; });
    if (o.sacs) for (let i = 0; i < 4; i++) s += `<path d="M${w - 70 + i * 12} ${h - 26} q4 -16 8 0" fill="none" stroke="#f9a8d4" stroke-width="4" stroke-linecap="round"/>`;
    s += `<path d="M${w - 30} ${h - 4} L${w + 6} ${h - 20}" stroke="url(#ivSteel)" stroke-width="3" stroke-linecap="round"/><path d="M${w - 34} ${h - 6} L${w + 2} ${h - 4}" stroke="url(#ivSteel)" stroke-width="2.4" stroke-linecap="round"/>`;
    return { w: w + 8, h, svg: s };
  };

  // ligated gut sacs hanging in aerated beakers of Ringer; o.swell = [0..1]
  WB.sacBeakers = (o = {}) => {
    const n = o.n ?? 4, bw = 52, w = n * (bw + 8) + 10, h = 132;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="0" y="4" width="${w}" height="5" rx="2" fill="url(#ivSteelH)"/>`;
    for (let i = 0; i < n; i++) {
      const x = 8 + i * (bw + 8), cx = x + bw / 2, sw = (o.swell || [])[i] ?? 0;
      s += `<rect x="${x}" y="44" width="${bw}" height="${h - 46}" rx="4" fill="url(#wbWater)" opacity=".45"/>
        <line x1="${cx}" y1="8" x2="${cx}" y2="62" stroke="#f5f5f4" stroke-width="1"/>
        <ellipse cx="${cx}" cy="${84}" rx="${f2(8 + sw * 6)}" ry="${f2(20 + sw * 4)}" fill="#f9a8d4" stroke="#be185d" stroke-width=".9" opacity=".92"/>
        <line x1="${cx + 14}" y1="14" x2="${cx + 14}" y2="${h - 10}" stroke="#94a3b8" stroke-width="1.3"/>`;
      for (let b = 0; b < 4; b++) s += `<circle cx="${cx + 14 + (b % 2) * 3}" cy="${h - 22 - b * 16}" r="${1.4 + (b % 2)}" fill="#fff" opacity=".75"/>`;
      s += `<rect x="${x}" y="40" width="${bw}" height="${h - 42}" rx="4" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width="1"/>`;
      if (o.labels) s += T(cx, h - 6, o.labels[i] || '', { fs: 6.5, fill: '#e2e8f0' });
    }
    return { w, h, svg: s };
  };

  // an anaesthetised rat on a heating pad, with limb electrodes when o.leads
  WB.heatPad = (o = {}) => {
    const w = 200, h = 70;
    let s = `${shadow(w / 2, h, w / 2)}<path d="M16 14 L${w - 16} 14 L${w - 2} ${h - 8} L2 ${h - 8} Z" fill="url(#wbPad)" stroke="#9a3412"/><path d="M2 ${h - 8} L${w - 2} ${h - 8} L${w - 2} ${h - 2} L2 ${h - 2} Z" fill="#7c2d12"/>
      ${T(26, h - 12, '37 °C', { fs: 7, fill: '#fff7ed', mono: true })}`;
    if (typeof animalAt === 'function') s += `<g transform="translate(${w / 2 - 6} ${h / 2 - 2}) scale(1 .6)">${animalAt('rat', 0, 0, 104, { top: true })}</g>`;
    if (o.leads) [['#dc2626', 76, 26], ['#111827', 70, 50], ['#16a34a', 122, 48]].forEach(([c, x, y]) => { s += `<path d="M${x} ${y} C${x + 30} ${y - 26} ${w - 30} 0 ${w + 4} ${8 + (x % 7)}" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="2" fill="#e5e7eb"/>`; });
    return { w: w + 6, h, svg: s };
  };

  // an ECG recorder: screen with the trace, paper and controls
  WB.ecgRec = (o = {}) => {
    const w = 214, h = 120;
    let d = 'M20 52';
    for (let k = 0; k < 6; k++) { const b = 20 + k * 22; d += ` L${b + 6} 52 l2 -3 l2 3 l3 0 l1 2 l2 -26 l2 30 l1 -6 l3 0 q2 -6 4 0`; }
    return { w, h, svg: `${shadow(w / 2, h, w / 2)}<rect x="2" y="8" width="${w - 4}" height="${h - 10}" rx="8" fill="url(#wbBody)" stroke="#64748b"/>
      <rect x="12" y="18" width="140" height="64" rx="3" fill="#031b12" stroke="#334155"/>${o.trace === false ? '' : `<path d="${d}" fill="none" stroke="#4ade80" stroke-width="1.3"/>`}
      ${T(16, 30, o.lead || 'Lead II', { fs: 6.5, a: 'start', fill: '#86efac', mono: true })}${T(148, 30, o.speed || '100 mm/s', { fs: 6.5, a: 'end', fill: '#86efac', mono: true })}
      <rect x="160" y="18" width="42" height="12" rx="2" fill="#475569"/>${['#16a34a', '#475569', '#475569', '#dc2626'].map((c, i) => `<rect x="${160 + (i % 2) * 22}" y="${38 + Math.floor(i / 2) * 16}" width="18" height="11" rx="2" fill="${c}"/>`).join('')}
      <rect x="20" y="88" width="124" height="22" fill="url(#ivPaper)" stroke="#d6cec2"/><path d="M24 101 l20 0 l2 -6 l2 8 l1 -2 l18 0 l2 -6 l2 8 l1 -2 l18 0 l2 -6 l2 8 l1 -2 l20 0" fill="none" stroke="#111827" stroke-width=".8"/>
      <circle cx="${w - 20}" cy="${h - 18}" r="5" fill="#16a34a"/>` };
  };

  // an open-field arena of white perspex with a mouse in it
  WB.arena = (o = {}) => {
    const w = 180, h = 104;
    let s = `${shadow(w / 2, h, w / 2)}<path d="M24 22 L${w - 24} 22 L${w - 2} ${h - 4} L2 ${h - 4} Z" fill="#f1f5f9" stroke="#94a3b8"/>`;
    for (let i = 1; i < 4; i++) { const t = i / 4; s += `<line x1="${f2(24 - 22 * 0 + (w - 48) * t)}" y1="22" x2="${f2(2 + (w - 4) * t)}" y2="${h - 4}" stroke="#cbd5e1" stroke-width=".8"/><line x1="${f2(24 - 22 * t)}" y1="${f2(22 + (h - 26) * t)}" x2="${f2(w - 24 + 22 * t)}" y2="${f2(22 + (h - 26) * t)}" stroke="#cbd5e1" stroke-width=".8"/>`; }
    if (typeof animalAt === 'function') s += `<g transform="translate(${w / 2 + 8} ${h / 2 + 12}) scale(1 .7)">${animalAt(o.kind || 'mouse', 0, 0, 52, { top: true })}</g>`;
    s += `<path d="M24 22 L24 2 L${w - 24} 2 L${w - 24} 22" fill="url(#wbPerspex)" stroke="#e2e8f0"/><path d="M2 ${h - 4} L2 ${h - 30} L24 2 L24 22 Z" fill="url(#wbPerspex)" stroke="#e2e8f0"/><path d="M${w - 2} ${h - 4} L${w - 2} ${h - 30} L${w - 24} 2 L${w - 24} 22 Z" fill="url(#wbPerspex)" stroke="#e2e8f0"/>`;
    return { w, h, svg: s };
  };

  // a wire grid on a stand for grip strength
  WB.grip = () => {
    const w = 110, h = 120;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="10" y="${h - 8}" width="${w - 20}" height="6" rx="2" fill="#475569"/><rect x="18" y="20" width="4" height="${h - 26}" fill="url(#ivSteel)"/><rect x="${w - 22}" y="20" width="4" height="${h - 26}" fill="url(#ivSteel)"/>`;
    for (let x = 22; x <= w - 22; x += 6) s += `<line x1="${x}" y1="20" x2="${x}" y2="70" stroke="#94a3b8" stroke-width=".8"/>`;
    for (let y = 20; y <= 70; y += 6) s += `<line x1="22" y1="${y}" x2="${w - 22}" y2="${y}" stroke="#94a3b8" stroke-width=".8"/>`;
    if (typeof animalAt === 'function') s += `<g transform="translate(${w / 2} 50) rotate(-90)">${animalAt('mouse', 0, 0, 44, { top: true })}</g>`;
    return { w, h, svg: s };
  };

  // a hand-held glucometer with a strip
  WB.glucometer = (o = {}) => {
    const w = 70, h = 100;
    return { w, h, svg: `${shadow(w / 2, h, w / 2)}<rect x="6" y="10" width="58" height="86" rx="12" fill="url(#wbDark)" stroke="#020617"/>
      <rect x="14" y="20" width="42" height="28" rx="3" fill="url(#ivLcd)"/>${T(52, 36, o.val ?? '- - -', { fs: 11, a: 'end', fill: '#16220f', mono: true })}${T(52, 44, 'mg/dL', { fs: 5.5, a: 'end', fill: '#33432a', mono: true })}
      <circle cx="35" cy="66" r="9" fill="#334155" stroke="#64748b"/><rect x="30" y="0" width="10" height="14" fill="#e2e8f0" stroke="#94a3b8" stroke-width=".6"/><rect x="31" y="2" width="8" height="4" fill="#fbbf24"/>` };
  };

  // a Potter-Elvehjem homogeniser over a beaker of ice
  WB.homogeniser = () => {
    const w = 96, h = 200;
    return { w, h, svg: `${shadow(w / 2, h, w / 2)}<rect x="8" y="${h - 10}" width="80" height="8" rx="2" fill="#334155"/><rect x="70" y="6" width="6" height="${h - 14}" fill="url(#ivSteel)"/>
      <rect x="22" y="14" width="56" height="42" rx="6" fill="url(#wbBody)" stroke="#64748b"/><rect x="28" y="22" width="22" height="9" rx="2" fill="url(#ivLcd)"/><circle cx="64" cy="34" r="6" fill="url(#wbDark)"/>
      <rect x="40" y="56" width="4" height="70" fill="url(#ivSteel)"/>
      <path d="M22 ${h - 64} L66 ${h - 64} L62 ${h - 12} L26 ${h - 12} Z" fill="url(#ivGlass)" stroke="#e2e8f0"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${26 + i * 8}" y="${h - 50 + (i % 2) * 4}" width="8" height="7" rx="2" fill="#e0f2fe" stroke="#bae6fd"/>`).join('')}
      <rect x="35" y="${h - 100}" width="14" height="64" rx="6" fill="url(#ivGlass)" stroke="#e2e8f0"/><rect x="36" y="${h - 70}" width="12" height="32" rx="5" fill="#fca5a5" opacity=".8"/>` };
  };

  // a chart pinned to the wall: o.lines of text, or o.flow for a dosing flow chart
  WB.poster = (o = {}) => {
    const w = o.w ?? 160, h = o.h ?? 112;
    let s = `<rect x="3" y="3" width="${w - 3}" height="${h - 3}" fill="#000" opacity=".3"/><rect x="0" y="0" width="${w - 3}" height="${h - 3}" fill="url(#ivPaper)" stroke="#d6cec2"/>
      <circle cx="10" cy="8" r="3" fill="#dc2626"/><circle cx="${w - 13}" cy="8" r="3" fill="#dc2626"/>${T((w - 3) / 2, 18, o.title || '', { fs: 8, fill: '#7c2d12', w: 700 })}`;
    if (o.flow) {
      const bx = (x, y, t) => `<rect x="${x - 22}" y="${y}" width="44" height="13" rx="2" fill="#e0f2fe" stroke="#0369a1" stroke-width=".7"/>${T(x, y + 9, t, { fs: 6, fill: '#0c4a6e', w: 600 })}`;
      s += bx(w / 2, 26, o.flow[0]) + `<path d="M${w / 2} 39 L${w / 2 - 40} 54 M${w / 2} 39 L${w / 2 + 40} 54" stroke="#475569" stroke-width=".8"/>` + bx(w / 2 - 40, 55, o.flow[1]) + bx(w / 2 + 40, 55, o.flow[2])
        + `<path d="M${w / 2 - 40} 68 L${w / 2 - 40} 82 M${w / 2 + 40} 68 L${w / 2 + 40} 82" stroke="#475569" stroke-width=".8"/>` + bx(w / 2 - 40, 83, o.flow[3]) + bx(w / 2 + 40, 83, o.flow[4]);
    } else (o.lines || []).forEach((l, i) => { s += T(10, 32 + i * 11, l, { fs: 6.8, a: 'start', fill: '#1c1917', mono: true }); });
    return { w, h, svg: s };
  };

  // a small jacketed organ bath on its stand
  WB.organBath = () => {
    const w = 96, h = 190;
    let s = `${shadow(w / 2, h, w / 2)}<rect x="10" y="${h - 10}" width="76" height="8" rx="2" fill="#334155"/><rect x="72" y="4" width="5" height="${h - 12}" fill="url(#ivSteel)"/><rect x="40" y="20" width="36" height="5" fill="url(#ivSteel)"/>
      <rect x="22" y="56" width="44" height="100" rx="8" fill="url(#wbWater)" opacity=".35"/><rect x="30" y="64" width="28" height="82" rx="5" fill="url(#ivSaline)"/>
      <line x1="44" y1="24" x2="44" y2="104" stroke="#f5f5f4" stroke-width="1"/><path d="M42 104 q-4 10 2 20 q4 8 0 16" fill="none" stroke="#fb7185" stroke-width="4" stroke-linecap="round"/>`;
    for (let b = 0; b < 4; b++) s += `<circle cx="${52 + (b % 2) * 2}" cy="${138 - b * 18}" r="1.6" fill="#fff" opacity=".8"/>`;
    s += `<rect x="22" y="56" width="44" height="100" rx="8" fill="url(#ivGlass)" stroke="#e2e8f0"/><path d="M40 156 L48 156 L46 ${h - 12} L42 ${h - 12} Z" fill="url(#ivGlass)" stroke="#e2e8f0"/>`;
    return { w, h, svg: s };
  };

  // side by side, bottoms aligned
  WB.row = (arts, gap = 8) => {
    const h = Math.max(...arts.map(a => a.h)); let x = 0, s = '';
    arts.forEach(a => { s += at(a, x, h - a.h); x += a.w + gap; });
    return { w: x - gap, h, svg: s };
  };

  // ---------------------------------------------------------------- the bench
  // CONFIG.bench = { room, clock:[h,m], calm?, items:[{id, name, row?, art: st => drawing}],
  //   at: [[itemId, minutes, task?], ...] one per protocol step, traps: [itemId, ...] }
  // A step with a task is worked by hand before it counts as done. A task is one spec, an array of
  // specs run in turn, or a function returning either (called once the readings exist, so it can
  // read the module's own data). Specs:
  //   { type:'weigh', kind:'rat', n:3, range:[150,200], dp:0, unit:'g', key:'w', label?, weights? }
  //   { type:'dose', from:'w' | [weights], mgkg, conc, du:'mg' | mlkg, drug, n? }
  //   { type:'wait', mins, item?, say? }                     the lab clock runs, at a speed you set
  //   { type:'count', mins, target, what:'writhes', item? } press Count (or Space) at each event
  //   { type:'read', item?, rows:[[label, value, unit, dp?], ...] }   the instrument shows each value
  // Art reads the bench through st: st.show(id) (what an instrument shows now, e.g. {g} on a
  // balance), st.live(id) ({frac, on} while a wait or count runs there) and st.did(k).
  const css = `
    .wb-scene { display:block; width:100%; height:auto; user-select:none; -webkit-user-select:none; }
    .wb-scene text { pointer-events:none; }
    .wb-it { cursor:pointer; outline:none; }
    .wb-it:hover > .wb-art, .wb-it:focus-visible > .wb-art { filter: drop-shadow(0 0 6px rgba(253,224,71,.95)); }
    .wb-it.wb-hint > .wb-art { animation: wbPulse 1.3s ease-in-out infinite; }
    .wb-it.wb-flash > .wb-art { animation: wbFlash .9s ease-out 1; }
    @keyframes wbPulse { 0%,100% { filter: drop-shadow(0 0 2px rgba(56,189,248,.3)); } 50% { filter: drop-shadow(0 0 10px rgba(56,189,248,1)); } }
    @keyframes wbFlash { 0% { filter: drop-shadow(0 0 14px rgba(74,222,128,1)) brightness(1.25); } 100% { filter: none; } }
    .wb-acts { display:flex; flex-direction:column; gap:5px; }
    .wb-acts button { text-align:left; font-weight:500; }
    .wb-log { font-size:12px; color:#047857; padding-left:18px; list-style:decimal; columns: 2 260px; column-gap: 22px; }
    .wb-log li { break-inside: avoid; margin-bottom: 2px; }
    .wb-panel { display:grid; grid-template-columns: minmax(0, 1fr); gap:10px; margin-top:10px; }
    @media (min-width: 900px) { .wb-panel { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); } }
    .wb-task { border-left: 4px solid #f59e0b; }
    .wb-part { font-size:11px; color:#92400e; font-weight:700; text-transform:uppercase; letter-spacing:.06em; margin:-2px 0 6px; }
    .wb-say { font-size:12.5px; color:#1e293b; line-height:1.55; margin-bottom:8px; }
    .wb-entry { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-top:4px; }
    .wb-entry label { font-size:12.5px; color:#0a1f44; font-weight:600; width:100%; }
    .wb-entry .xb-in { width:110px; font-size:14px; padding:6px 8px; }
    .wb-msg { font-size:12px; margin-top:6px; min-height:16px; }
    .wb-msg.bad { color:#b91c1c; } .wb-msg.ok { color:#047857; }
    .wb-bar { height:10px; border-radius:6px; background:#e2e8f0; overflow:hidden; margin:6px 0; }
    .wb-bar > i { display:block; height:100%; width:0; background:linear-gradient(90deg,#38bdf8,#0ea5e9); }
    .wb-speed { display:flex; flex-wrap:wrap; gap:5px; align-items:center; font-size:12px; color:#475569; }
    .wb-speed b { font-family:'JetBrains Mono', monospace; color:#0a1f44; min-width:64px; }
    .wb-count { font-size:18px !important; padding:12px 22px !important; background:#b45309 !important; }
    .wb-count.hit { background:#16a34a !important; }
    .wb-readout { display:none; font-family:'JetBrains Mono', monospace; font-size:15px; font-weight:700; color:#fde68a; background:#0f172a; border-radius:6px; padding:6px 10px; margin:4px 0 6px; }
    @media (max-width: 640px) { .wb-readout { display:inline-block; } }
    .wb-nb { width:100%; border-collapse:collapse; font-size:11.5px; margin-top:4px; }
    .wb-nb td { border-top:1px solid #e2e8f0; padding:3px 4px; }
    .wb-nb td:nth-child(2) { font-family:'JetBrains Mono', monospace; text-align:right; white-space:nowrap; }
    .wb-nb td:nth-child(3) { width:16px; text-align:center; }`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const SW = 1000, SH = 540, BENCH = 412;
  const B = () => CONFIG.bench;
  const W = () => S.wb || (S.wb = freshWB());
  const freshWB = () => ({ task: null, vals: {}, show: {}, live: {}, notes: [], pre: null, right: 0, total: 0 });
  const itemOf = k => (k >= 100 ? (B().traps || [])[k - 100] : (B().at[k] || [])[0]);
  const stepMin = k => (B().at[k] || [])[1] || 0;
  const taskMins = () => { const t = W().task; return t ? Math.min(t.elapsed, stepMin(t.k)) : 0; };
  const labMinutes = () => { let m = 0; for (let k = 0; k < S.done; k++) m += stepMin(k); return m + 5 * S.errs.length; };
  const nowMin = () => labMinutes() + taskMins();
  const startMin = () => { const c = B().clock || [9, 0]; return c[0] * 60 + (c[1] || 0); };
  const clockText = m => { const t = startMin() + m, d = Math.floor(t / 1440) + 1, hh = Math.floor(t % 1440 / 60), mm = Math.floor(t % 60); return `Day ${d} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };
  const handAngles = m => { const t = startMin() + m; return [((t / 60) % 12) * 30, (t % 60) * 6]; };
  const state = () => {
    const P = CONFIG.protocol, w = W();
    return { done: S.done, built: S.built, finished: S.done >= P.steps.length, did: k => S.done > k,
      show: id => w.show[id] || {}, live: id => w.live[id] || {}, val: key => w.vals[key] };
  };
  const decimals = v => { const s = String(v); return s.includes('.') ? Math.min(3, s.split('.')[1].length) : 0; };
  const fmt = (v, dp) => (+v).toFixed(dp);
  const aname = (sub, j) => (sub.who ? sub.who[j] : `${sub.label || sub.kind || 'animal'} ${j + 1}`);
  const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);

  function rowLayout(items, L, st) {
    const gap = L.gap;
    const arts = items.map(it => ({ it, a: it.art(st) }));
    const nat = arts.map(x => Math.min(1, L.maxH / x.a.h));
    // each piece takes the wider of its drawing and its name plate, which does not shrink
    const lab = arts.map(x => labW(x.it.name));
    const avail = L.x1 - L.x0;
    const total = k => arts.reduce((s, x, i) => s + Math.max(x.a.w * nat[i] * k, lab[i]), 0) + gap * k * (arts.length - 1);
    let k = 1;
    for (let i = 0; i < 12 && total(k) > avail; i++) k *= Math.max(0.7, avail / total(k));
    let x = L.x0 + (avail - total(k)) / 2;
    return arts.map((x0, i) => {
      const s = nat[i] * k, w = x0.a.w * s, h = x0.a.h * s, slot = Math.max(w, lab[i]);
      const r = { ...x0, s, x: x + (slot - w) / 2, y: L.base - h, w, h, labY: L.labY };
      x += slot + gap * k; return r;
    });
  }
  const labW = name => Math.max(64, String(name).length * 6 + 18);

  function sceneSVG() {
    const st = state(), b = B(), items = b.items || [];
    const shelfItems = items.filter(i => i.row === 'shelf'), benchItems = items.filter(i => i.row !== 'shelf');
    // the bench row first; the wall shelf goes just above its tallest piece, and the wall above
    // that is cropped so the apparatus fills the picture
    const benchPlaced = rowLayout(benchItems, { x0: 24, x1: 976, maxH: 300, base: BENCH + 40, labY: BENCH + 70, gap: 22 }, st);
    const benchTop = Math.min(BENCH - 60, ...benchPlaced.map(p => p.y));
    // the shelf only spans the left of the wall, so only the pieces under it set its height
    const underShelf = Math.min(BENCH - 60, ...benchPlaced.filter(p => p.x < 820).map(p => p.y));
    const shelfY = underShelf - 40;
    const shelfPlaced = rowLayout(shelfItems, { x0: 46, x1: 800, maxH: 118, base: shelfY - 1, labY: shelfY + 24, gap: 30 }, st);
    const placed = [...shelfPlaced, ...benchPlaced];
    // keep the clock (and its readout) clear of the tallest piece on the right
    const rightTop = Math.min(BENCH, ...benchPlaced.filter(p => p.x + p.w > 850).map(p => p.y));
    const contentTop = Math.min(benchTop + 30, rightTop, ...shelfPlaced.map(p => p.y));
    const top = Math.max(0, Math.round(contentTop - 172)), cy = top + 78;
    const mins = nowMin(), [ha, ma] = handAngles(mins);
    const doneAt = id => { let n = 0, t = 0; b.at.forEach((a, k) => { if (a[0] === id) { t++; if (S.done > k) n++; } }); return [n, t]; };
    let body = `<defs>${WB_DEFS}</defs>`;
    if (shelfItems.length) body += `<rect x="30" y="${shelfY}" width="790" height="8" fill="url(#ivSteelH)"/><rect x="30" y="${shelfY + 8}" width="790" height="3" fill="#000" opacity=".35"/>
      <path d="M70 ${shelfY + 8} l0 14 l14 -14 Z M770 ${shelfY + 8} l0 14 l-14 -14 Z" fill="#64748b"/>`;
    body += `<rect x="20" y="${top + 18}" width="${Math.max(170, String(b.room || '').length * 8.4 + 30)}" height="30" rx="4" fill="#0f172a" opacity=".8" stroke="#334155"/>
      ${T(34, top + 38, b.room || 'Laboratory', { fs: 14, a: 'start', fill: '#e2e8f0', w: 700 })}
      <circle cx="930" cy="${cy}" r="44" fill="#f8fafc" stroke="#334155" stroke-width="5"/>`;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; body += `<line x1="${f2(930 + Math.sin(a) * 34)}" y1="${f2(cy - Math.cos(a) * 34)}" x2="${f2(930 + Math.sin(a) * 39)}" y2="${f2(cy - Math.cos(a) * 39)}" stroke="#334155" stroke-width="${i % 3 ? 1.4 : 2.6}"/>`; }
    body += `<line id="wbHr" x1="930" y1="${cy}" x2="930" y2="${cy - 24}" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round" transform="rotate(${f2(ha)} 930 ${cy})"/>
      <line id="wbMn" x1="930" y1="${cy}" x2="930" y2="${cy - 34}" stroke="#0f172a" stroke-width="3" stroke-linecap="round" transform="rotate(${f2(ma)} 930 ${cy})"/><circle cx="930" cy="${cy}" r="3.5" fill="#dc2626"/>
      <rect x="866" y="${cy + 52}" width="128" height="24" rx="4" fill="#0f172a" opacity=".85"/><text id="wbClock" x="930" y="${cy + 69}" font-size="12" fill="#fde68a" text-anchor="middle" font-family="JetBrains Mono, monospace">${clockText(mins)}</text>`;
    clockCy = cy;
    let callouts = '';
    placed.forEach(p => {
      const id = p.it.id, sel = S.wbSel === id, [n, t] = doneAt(id);
      const cls = `wb-it${S.wbHint === id ? ' wb-hint' : ''}`;
      body += `<g class="${cls}" data-id="${id}" role="button" tabindex="0" aria-label="${esc(p.it.name)}" onclick="wbPick('${id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();wbPick('${id}')}">
        <rect x="${f2(p.x - 8)}" y="${f2(p.y - 8)}" width="${f2(p.w + 16)}" height="${f2(p.labY - p.y + 14)}" rx="8" fill="#fff" fill-opacity="${sel ? 0.07 : 0}" ${sel ? 'stroke="#fbbf24" stroke-width="2" stroke-dasharray="6 4"' : ''}/>
        <g class="wb-art" transform="translate(${f2(p.x)} ${f2(p.y)}) scale(${f2(p.s)})">${p.a.svg}</g>`;
      const lw = labW(p.it.name);
      body += `<rect x="${f2(p.x + p.w / 2 - lw / 2)}" y="${f2(p.labY - 12)}" width="${f2(lw)}" height="18" rx="9" fill="${sel ? '#f59e0b' : '#0f172a'}" opacity=".9" stroke="${sel ? '#fde68a' : '#334155'}"/>
        ${T(p.x + p.w / 2, p.labY + 1, p.it.name, { fs: 10, fill: sel ? '#111827' : '#e2e8f0', w: 600 })}`;
      if (t) body += `<circle cx="${f2(p.x + p.w + 2)}" cy="${f2(p.y + 2)}" r="10" fill="${n === t ? '#10b981' : '#334155'}" stroke="#0f172a"/>${T(p.x + p.w + 2, p.y + 5.5, n === t ? '✓' : `${n}/${t}`, { fs: n === t ? 11 : 8, fill: '#fff', w: 700 })}`;
      body += '</g>';
      // an event to count: the piece lights up for a moment
      if (st.live(id).on) body += `<rect x="${f2(p.x - 10)}" y="${f2(p.y - 10)}" width="${f2(p.w + 20)}" height="${f2(p.h + 20)}" rx="10" fill="#fde047" fill-opacity=".12" stroke="#fde047" stroke-width="3"/>`;
      // what the instrument shows, large enough to read off the screen
      const r = st.show(id).read;
      if (r) {
        const txt = `${r[0]}: ${r[1]}${r[2] ? ' ' + r[2] : ''}`, w = Math.max(110, txt.length * 8.2 + 26);
        const cx = Math.min(Math.max(p.x + p.w / 2, w / 2 + 8), 850 - w / 2), y = Math.max(top + 58, p.y - 46);
        callouts += `<path d="M${f2(cx - 8)} ${f2(y + 30)} L${f2(p.x + p.w / 2)} ${f2(Math.max(y + 40, p.y + 6))} L${f2(cx + 8)} ${f2(y + 30)} Z" fill="#0f172a" stroke="#fde68a" stroke-width="1.5"/>
          <rect x="${f2(cx - w / 2)}" y="${f2(y)}" width="${f2(w)}" height="31" rx="6" fill="#0f172a" stroke="#fde68a" stroke-width="2"/>
          ${T(cx, y + 21, txt, { fs: 14, fill: '#fde68a', mono: true, w: 700 })}`;
      }
    });
    body += callouts;
    return ivScene(SW, SH, body, { benchY: BENCH, max: 4000 })
      .replace(`viewBox="0 0 ${SW} ${SH}"`, `viewBox="0 ${top} ${SW} ${SH - top}"`)
      .replace('<svg ', '<svg class="wb-scene" role="group" aria-label="Laboratory bench" ');
  }
  let clockCy = 78;

  // ---------------------------------------------------------------- hands-on tasks
  // the readings are made the first time a task needs them, and kept for the worksheet
  function ensureData() { const w = W(); if (!w.pre) w.pre = CONFIG.build ? CONFIG.build(S.errs.length) : CONFIG.cases; }
  const resolve = x => { if (typeof x === 'function') { ensureData(); return x(); } return x; };
  const itemName = id => { const it = (B().items || []).find(i => i.id === id); return it ? it.name.toLowerCase() : id; };

  function record(label, val, unit, ok) {
    const w = W(); w.notes.push({ label, val, unit: unit || '', ok }); w.total++; if (ok) w.right++;
  }
  function entryHTML(label, unit) {
    return `<div class="wb-entry"><label for="wbIn">${label}</label><input id="wbIn" class="xb-in" type="text" inputmode="decimal" autocomplete="off" onkeydown="if(event.key==='Enter'){event.preventDefault();wbTask('enter')}">${unit ? `<span class="mono">${unit}</span>` : ''}<button class="xb-btn" onclick="wbTask('enter')">Write it down</button></div>`;
  }
  // on a phone the bench is too small to read, so the display is repeated beside the entry
  const readoutHTML = id => { const r = (W().show[id] || {}).read; return r ? `<div class="wb-readout">${esc(cap(itemName(id)))}: ${r[1]}${r[2] ? ' ' + r[2] : ''}</div>` : ''; };
  const msgHTML = r => `<div class="wb-msg ${r.msgBad ? 'bad' : 'ok'}" id="wbMsg">${r.msg || ''}</div>`;
  const readNum = () => { const el = document.getElementById('wbIn'); const v = el ? String(el.value).trim().replace(',', '.') : ''; return v === '' || !isFinite(+v) ? null : +v; };

  function startTask(k, spec) {
    const w = W(), id = itemOf(k);
    let list = resolve(spec); if (!Array.isArray(list)) list = [list];
    w.task = { k, id, list, i: 0, base: 0, elapsed: 0, run: null };
    S.wbSel = id; S.wbHint = id;
    startSub();
    renderBench(); focusIn();
  }
  function startSub() {
    const t = W().task, w = W();
    const sub = t.list[t.i] = resolve(t.list[t.i]);
    const item = sub.item || t.id, r = { j: 0, tries: 0, msg: '', item };
    t.run = r;
    if (sub.type === 'weigh') {
      const n = sub.n || (sub.who ? sub.who.length : 1), [lo, hi] = sub.range || [150, 200], dp = sub.dp || 0;
      r.w = (resolve(sub.weights) || Array.from({ length: n }, () => lo + Math.random() * (hi - lo))).map(v => +(+v).toFixed(dp));
      w.vals[sub.key || 'w'] = r.w; r.placed = false;
    } else if (sub.type === 'dose') {
      let src = typeof sub.from === 'string' ? w.vals[sub.from] : resolve(sub.from);
      if (src && sub.pick) src = sub.pick.map(i => src[i]);
      r.w = (src && src.length ? src : [200]).slice(0, sub.n || 3);
      const per = sub.mlkg != null ? sub.mlkg : sub.mgkg / sub.conc;
      r.v = r.w.map(g => g / 1000 * per);
    } else if (sub.type === 'read') {
      r.rows = resolve(sub.rows);
      showRow();
    } else if (sub.type === 'wait' || sub.type === 'count') {
      // about 12 s of real time for a wait, 40 s for a count, whatever the lab time
      r.el = 0; r.speed = sub.type === 'count' ? sub.mins * 60 / 40 : Math.max(1, Math.round(sub.mins * 60 / 12));
      w.live[item] = { frac: 0, on: false, m: 0 };
      if (sub.type === 'count') {
        const n = Math.max(0, Math.round(resolve(sub.target))); r.target = n; r.n = 0;
        // spread the events through the period so none come too close together to count
        r.ev = Array.from({ length: n }, (_, i) => (i + 0.15 + Math.random() * 0.7) / n * sub.mins * 0.97);
        r.onFor = 0.45 * r.speed / 60; r.running = false;
      } else { r.running = true; go(); }
    }
  }
  function showRow() {
    const t = W().task, r = t.run, row = r.rows[r.j];
    W().show[r.item] = { read: [row[0], fmt(row[1], row[3] ?? decimals(row[1])), row[2] || ''] };
  }
  function endSub() {
    const t = W().task, w = W();
    delete w.live[t.run.item]; delete w.show[t.run.item];
    t.i++;
    if (t.i >= t.list.length) { endTask(); return; }
    startSub(); renderBench(); focusIn();
  }
  function endTask() {
    const w = W(), t = w.task, before = nowMin();
    stop(); w.task = null; S.wbHint = null;
    t.list.forEach(s => { delete w.live[s.item || t.id]; delete w.show[s.item || t.id]; });
    doStep(t.k);
    if (S.done >= CONFIG.protocol.steps.length) S.wbSel = null;
    renderBench(); flash(t.id); animateClock(before, labMinutes());
  }
  const focusIn = () => setTimeout(() => { const el = document.getElementById('wbIn'); if (el) el.focus({ preventScroll: true }); }, 0);

  // the live part: the clock runs, the art on the bench follows, and counted events flash
  let raf = 0, lastT = 0, lastDraw = 0;
  function go() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function loop(now) {
    raf = 0;
    const w = W(), t = w.task; if (!t || !t.run || !t.run.running) return;
    const r = t.run, sub = t.list[t.i];
    const dt = Math.min(0.5, (now - lastT) / 1000); lastT = now;
    r.el = Math.min(sub.mins, r.el + dt * r.speed / 60);
    t.elapsed = t.base + r.el;
    const on = sub.type === 'count' && r.ev.some(e => r.el >= e && r.el < e + r.onFor);
    w.live[r.item] = { frac: r.el / sub.mins, on, m: r.el };
    if (now - lastDraw > 80 || on !== r.wasOn) { lastDraw = now; r.wasOn = on; redraw(); }
    if (r.el >= sub.mins) { r.running = false; t.base += sub.mins; finishTimed(); return; }
    raf = requestAnimationFrame(loop);
  }
  function redraw() {
    const sc = document.querySelector('svg.wb-scene'); if (sc) sc.outerHTML = sceneSVG();
    const t = W().task; if (!t || !t.run) return;
    const r = t.run, sub = t.list[t.i];
    const bar = document.getElementById('wbBar'); if (bar) bar.style.width = `${(r.el / sub.mins * 100).toFixed(1)}%`;
    const el = document.getElementById('wbEl'); if (el) el.textContent = durText(r.el) + ' of ' + durText(sub.mins);
  }
  const durText = m => (m >= 120 ? `${(m / 60).toFixed(m >= 600 ? 0 : 1)} h` : `${Math.floor(m)} min`);
  function finishTimed() {
    const t = W().task, r = t.run, sub = t.list[t.i];
    if (sub.type === 'count') {
      const ok = Math.abs(r.n - r.target) <= Math.max(2, Math.round(r.target * 0.15));
      record(`${cap(sub.what || 'events')} counted${sub.label ? ', ' + sub.label : ''}`, `${r.n}`, '', ok);
      showFeedback(ok ? `You counted ${r.n} ${sub.what || 'events'}. The recording shows ${r.target}: a good count.` : `You counted ${r.n} ${sub.what || 'events'}, but the recording shows ${r.target}. Watch closely and press once for each one.`, !ok);
      beep && beep(ok ? 'ok' : 'bad');
    }
    endSub();
  }

  global.wbTask = function (act, arg) {
    const w = W(), t = w.task; if (!t) return;
    const r = t.run, sub = t.list[t.i];
    if (act === 'speed') { r.speed = Math.max(1, Math.min(r.speed * arg, sub.mins * 60 / 2)); const s = document.getElementById('wbSpd'); if (s) s.textContent = `×${Math.round(r.speed)}`; return; }
    if (act === 'skip') { r.el = sub.mins; t.elapsed = t.base + r.el; r.running = false; stop(); t.base += sub.mins; finishTimed(); return; }
    if (act === 'begin') { r.running = true; renderBench(); go(); return; }
    if (act === 'count') { if (!r.running) return; r.n++; beep && beep('click'); const b = document.getElementById('wbCntN'); if (b) b.textContent = r.n; return; }
    if (act === 'place') { r.placed = true; const g = fmt(r.w[r.j], sub.dp || 0); w.show[r.item] = { g, read: [`Balance, ${aname(sub, r.j)}`, g, sub.unit || 'g'] };beep && beep('click'); renderBench(); focusIn(); return; }
    if (act !== 'enter') return;
    const x = readNum();
    if (x == null) { r.msg = 'Type a number first.'; r.msgBad = true; renderBench(); focusIn(); return; }
    let truth, ok, label, unit, after;
    if (sub.type === 'weigh') {
      const dp = sub.dp || 0; truth = r.w[r.j]; unit = sub.unit || 'g';
      ok = Math.abs(x - truth) < 0.5 * Math.pow(10, -dp) + 1e-9; label = `${cap(aname(sub, r.j))} weight`;
      after = () => { r.placed = false; delete w.show[r.item]; };
      r.shown = fmt(truth, dp);
    } else if (sub.type === 'dose') {
      truth = r.v[r.j]; unit = 'mL';
      ok = Math.abs(x - truth) <= Math.max(0.01, truth * 0.03); label = `${cap(sub.drug || 'dose')} for ${aname(sub, r.j)}`;
      r.shown = fmt(truth, truth < 1 ? 2 : 1);
    } else if (sub.type === 'read') {
      const row = r.rows[r.j], dp = row[3] ?? decimals(row[1]); truth = +row[1]; unit = row[2] || '';
      ok = Math.abs(x - truth) < 0.5 * Math.pow(10, -dp) + 1e-9; label = row[0];
      r.shown = fmt(truth, dp);
    } else return;
    if (!ok) {
      r.tries++;
      r.msgBad = true;
      r.msg = sub.type === 'dose'
        ? (r.tries >= 2 ? `Not quite. Volume (mL) = weight (kg) × dose per kg ÷ concentration. ${r.w[r.j]} g is ${fmt(r.w[r.j] / 1000, 3)} kg.` : 'That volume is not right. Check your units and work it again.')
        : `That is not what the ${itemName(r.item)} shows. Read it again.`;
      beep && beep('bad'); renderBench(); focusIn(); return;
    }
    record(label, sub.type === 'dose' ? fmt(x, decimals(x) || 2) : r.shown, unit, r.tries === 0);
    beep && beep('ok');
    r.msgBad = false;
    r.msg = sub.type === 'dose' ? `Drew up ${fmt(x, decimals(x) || 2)} mL and gave it.` : 'Noted.';
    if (after) after();
    r.j++; r.tries = 0;
    const n = sub.type === 'weigh' ? r.w.length : sub.type === 'dose' ? r.w.length : r.rows.length;
    if (sub.type === 'dose') flash(r.item);
    if (r.j >= n) { endSub(); return; }
    if (sub.type === 'read') showRow();
    renderBench(); focusIn();
  };

  function taskHTML() {
    const t = W().task, P = CONFIG.protocol, r = t.run, sub = t.list[t.i];
    let h = `<div class="xb-h">Step ${t.k + 1}: ${P.steps[t.k]}</div>${t.list.length > 1 ? `<div class="wb-part">Part ${t.i + 1} of ${t.list.length}</div>` : ''}`;
    const say = sub.say ? `<div class="wb-say">${sub.say}</div>` : '';
    if (sub.type === 'weigh') {
      const who = aname(sub, r.j), dp = sub.dp || 0;
      h += say || `<div class="wb-say">Weigh each ${sub.label || sub.kind || 'animal'} (${r.w.length} in all) and write the weight in the notebook${dp ? `, to ${dp} decimal place${dp > 1 ? 's' : ''}` : ' to the nearest gram'}.</div>`;
      h += r.placed ? readoutHTML(r.item) + entryHTML(`Weight of ${who}`, sub.unit || 'g') : `<button class="xb-btn" onclick="wbTask('place')">Put ${who} on the balance</button>`;
    } else if (sub.type === 'dose') {
      const per = sub.mlkg != null ? `${sub.mlkg} mL/kg` : `${sub.mgkg} ${sub.du || 'mg'}/kg from a ${sub.conc} ${sub.du || 'mg'}/mL solution`;
      h += say || `<div class="wb-say">Give ${sub.drug || 'the dose'} at ${per}. Work out each volume from the weight in your notebook.</div>`;
      h += `<div class="wb-say" style="margin-bottom:2px"><b>${cap(aname(sub, r.j))}</b> weighs <b class="mono">${r.w[r.j]} g</b>.</div>${entryHTML('Volume to draw up', 'mL')}`;
    } else if (sub.type === 'read') {
      const row = r.rows[r.j];
      h += say || `<div class="wb-say">Read the ${itemName(r.item)} and write each value in the notebook (${r.j + 1} of ${r.rows.length}).</div>`;
      h += readoutHTML(r.item) + entryHTML(row[0], row[2]);
    } else if (sub.type === 'wait') {
      h += say || `<div class="wb-say">Wait ${durText(sub.mins)}. The lab clock runs; speed it up if you like.</div>`;
      h += `<div class="wb-bar"><i id="wbBar" style="width:${(r.el / sub.mins * 100).toFixed(1)}%"></i></div><div class="wb-speed"><span id="wbEl">${durText(r.el)} of ${durText(sub.mins)}</span></div>
        <div class="wb-speed" style="margin-top:6px">Speed <b id="wbSpd">×${Math.round(r.speed)}</b><button class="xb-btn sec" onclick="wbTask('speed',0.5)">Slower</button><button class="xb-btn sec" onclick="wbTask('speed',2)">Faster</button><button class="xb-btn sec" onclick="wbTask('skip')">Skip to the end</button></div>`;
    } else if (sub.type === 'count') {
      const what = sub.what || 'events';
      h += say || `<div class="wb-say">Watch the ${itemName(r.item)} for ${durText(sub.mins)} and count the ${what}${sub.label ? ` (${sub.label})` : ''}. Press <b>Count</b>, or the Space bar, once for each one.</div>`;
      h += r.running
        ? `<div class="wb-bar"><i id="wbBar" style="width:${(r.el / sub.mins * 100).toFixed(1)}%"></i></div><div class="wb-speed"><span id="wbEl">${durText(r.el)} of ${durText(sub.mins)}</span></div>
          <div style="margin-top:8px"><button id="wbCnt" class="xb-btn wb-count" onclick="wbTask('count')">Count · <span id="wbCntN">${r.n}</span></button></div>`
        : `<button class="xb-btn" onclick="wbTask('begin')">Start the timer and watch</button>`;
    }
    return `<div class="xb-card wb-task">${h}${msgHTML(r)}</div>`;
  }

  function notebookHTML() {
    const n = W().notes;
    if (!n.length) return '';
    return `<div class="xb-h" style="margin-top:10px">Lab notebook</div><table class="wb-nb">${n.map(e => `<tr><td>${e.label}</td><td>${e.val}${e.unit ? ' ' + e.unit : ''}</td><td title="${e.ok ? 'right first time' : 'corrected'}" style="color:${e.ok ? '#059669' : '#d97706'}">${e.ok ? '✓' : '↺'}</td></tr>`).join('')}</table>`;
  }

  function actionsHTML() {
    const P = CONFIG.protocol, b = B(), finished = S.done >= P.steps.length;
    if (finished) return `<div class="xb-h">Protocol complete</div><p style="font-size:12.5px;color:#475569;margin-bottom:8px">Every step is done. Your readings are in the notebook parts.</p><button class="xb-btn" onclick="goCase(0)">Go to the readings →</button>`;
    const it = (b.items || []).find(i => i.id === S.wbSel);
    if (!it) return `<div class="xb-h">What next?</div><p style="font-size:12.5px;color:#475569;line-height:1.5">Click a piece of apparatus on the bench to see what you can do with it. Work in the right order: step ${S.done + 1} of ${P.steps.length} is next. Some of the actions offered are mistakes.</p>`;
    const acts = S.pool.filter(x => !x.used && itemOf(x.k) === it.id);
    return `<div class="xb-h">At the ${esc(it.name.toLowerCase())}</div>${acts.length
      ? `<div class="wb-acts">${acts.map(x => `<button class="xb-btn sec" onclick="wbDo(${x.k})">${x.t}</button>`).join('')}</div>`
      : `<p style="font-size:12.5px;color:#64748b">Nothing left to do here. Try another piece of apparatus.</p>`}`;
  }

  function benchHTML() {
    const P = CONFIG.protocol, task = W().task;
    return `<h3 style="font-size:15px;font-weight:700;color:#0a1f44">${P.title}</h3>
      <p style="font-size:12.5px;color:#475569;margin:4px 0 10px">Click the apparatus to work at it. Weigh, dose, time and read the instruments yourself; the lab clock moves on as you go.</p>
      ${sceneSVG()}
      <div class="wb-panel">${task ? taskHTML() : `<div class="xb-card">${actionsHTML()}</div>`}
        <div class="xb-card"><div class="xb-h">Completed steps</div><ol class="wb-log">${P.steps.slice(0, S.done).map(s => `<li>${s}</li>`).join('') || '<li style="list-style:none;margin-left:-18px;color:#94a3b8">None yet</li>'}</ol>
        ${notebookHTML()}
        ${S.errs.length ? `<div class="xb-h" style="margin-top:10px">Technique notes</div><div>${S.errs.map(e => `<span class="flag">${e}</span>`).join(' ')}</div>` : ''}</div></div>`;
  }

  // ---------------------------------------------------------------- hooks into worksheet.js
  if (typeof protocolHTML === 'function') {
    const plainProtocol = protocolHTML;
    global.protocolHTML = function () { return CONFIG.bench ? benchHTML() : plainProtocol(); };
  }
  if (typeof renderBench === 'function') {
    const plainRender = renderBench;
    global.renderBench = function () {
      plainRender();
      if (!CONFIG.bench || !hasProtocol()) return;
      const first = $('caseTabs') && $('caseTabs').querySelector('button');
      if (first && first.lastChild) first.lastChild.textContent = 'Bench';
    };
  }
  if (typeof newWorksheet === 'function') {
    const plainNew = newWorksheet;
    global.newWorksheet = function () { stop(); S.wb = freshWB(); S.wbSel = null; S.wbHint = null; plainNew(); };
  }
  // readings made early for a task are the ones the worksheet uses
  if (typeof buildData === 'function') {
    const plainBuild = buildData;
    global.buildData = function () { const w = S.wb; if (CONFIG.bench && w && w.pre) { S.built = true; CONFIG.cases = w.pre; } else plainBuild(); };
  }
  if (typeof runAllInstant === 'function') {
    const plainAll = runAllInstant;
    global.runAllInstant = function () { stop(); if (S.wb) { S.wb.task = null; S.wb.show = {}; S.wb.live = {}; } S.wbHint = null; plainAll(); };
  }
  if (typeof buildResults === 'function') {
    const plainResults = buildResults;
    global.buildResults = function () {
      const res = plainResults(), w = S.wb;
      if (CONFIG.bench && w && w.total) res.rows.splice(3, 0, ['Bench readings right first time', `${w.right} / ${w.total}`]);
      return res;
    };
  }

  global.wbPick = function (id) {
    if (W().task) { showFeedback('Finish the task in hand first.', true); return; }
    S.wbSel = S.wbSel === id ? null : id; beep && beep('click'); renderBench();
  };

  let clockAnim = 0;
  function animateClock(from, to) {
    cancelAnimationFrame(clockAnim);
    const t0 = performance.now(), dur = 750;
    const tick = now => {
      const u = Math.min(1, (now - t0) / dur), m = from + (to - from) * (1 - Math.pow(1 - u, 3));
      const c = document.getElementById('wbClock'), hr = document.getElementById('wbHr'), mn = document.getElementById('wbMn');
      if (!c) return;
      const [ha, ma] = handAngles(m);
      c.textContent = clockText(m); hr.setAttribute('transform', `rotate(${f2(ha)} 930 ${clockCy})`); mn.setAttribute('transform', `rotate(${f2(ma)} 930 ${clockCy})`);
      if (u < 1) clockAnim = requestAnimationFrame(tick);
    };
    const m0 = Math.min(from, to);
    const c = document.getElementById('wbClock'); if (c) { const [ha, ma] = handAngles(m0); c.textContent = clockText(m0); document.getElementById('wbHr').setAttribute('transform', `rotate(${f2(ha)} 930 ${clockCy})`); document.getElementById('wbMn').setAttribute('transform', `rotate(${f2(ma)} 930 ${clockCy})`); }
    clockAnim = requestAnimationFrame(tick);
  }
  function flash(id) {
    const g = document.querySelector(`.wb-scene .wb-it[data-id="${id}"]`);
    if (g) { g.classList.add('wb-flash'); setTimeout(() => g.classList.remove('wb-flash'), 950); }
  }

  global.wbDo = function (k) {
    if (W().task) return;
    const spec = k < 100 ? (B().at[k] || [])[2] : null;
    if (spec && k === S.done) { beep && beep('click'); startTask(k, spec); return; }
    const before = labMinutes(), was = S.done, id = itemOf(k);
    doStep(k);
    if (k < 100 && S.done > was) { S.wbHint = null; if (S.done >= CONFIG.protocol.steps.length) S.wbSel = null; renderBench(); flash(id); animateClock(before, labMinutes()); }
    else if (k < 100) { S.wbHint = itemOf(S.done); renderBench(); }
    else {
      // desk modules whose figures are given, not measured: a mistake costs marks, not noise
      if (B().calm) { const tr = CONFIG.protocol.traps[k - 100]; showFeedback(`Mistake: ${tr.why}`, true); }
      renderBench(); flash(id); animateClock(before, labMinutes());
    }
  };

  // Space counts during a count, unless the student is typing or on a button
  global.addEventListener('keydown', e => {
    const t = S && S.wb && S.wb.task; if (!t || !t.run || !t.run.running || t.list[t.i].type !== 'count') return;
    if (e.key !== ' ' || (e.target && e.target.closest && e.target.closest('input,textarea,select,button'))) return;
    e.preventDefault(); global.wbTask('count');
  });

  // a quick self-check while authoring: every step and trap must name an item on the bench
  global.addEventListener('DOMContentLoaded', () => {
    const b = typeof CONFIG !== 'undefined' && CONFIG.bench; if (!b) return;
    const ids = new Set((b.items || []).map(i => i.id)), P = CONFIG.protocol || { steps: [], traps: [] };
    if (b.at.length !== P.steps.length) console.warn('workbench: at[] has', b.at.length, 'entries for', P.steps.length, 'steps');
    if ((b.traps || []).length !== (P.traps || []).length) console.warn('workbench: traps[] length differs from the protocol traps');
    [...b.at.map(a => a[0]), ...(b.traps || [])].forEach(id => { if (!ids.has(id)) console.warn('workbench: no item', id); });
  });

  // a stopwatch face for minutes of lab time
  WB.mmss = m => `${String(Math.floor(m)).padStart(2, '0')}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;

  global.WB = WB;
})(window);
