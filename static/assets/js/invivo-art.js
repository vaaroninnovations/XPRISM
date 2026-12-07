// XPRISM in-vivo bench art: the photographic-style apparatus the whole-animal modules share,
// drawn in the same idiom as the animal house in Exp 21 — tiled wall, epoxy bench, polycarbonate
// cages with steel bar lids, real glassware with meniscus and highlights, instruments with LCDs.
// Needs animal-art.js (ANI_DEFS and the photographic animal renders) and lab-core.js (clamp).
// Everything returns an SVG string; nothing here keeps state.
//
//   ivScene(w, h, body, o)              a lab-room <svg> with the shared materials in its defs
//   cageSVG(o) / cageRack(cages, o)     polycarbonate cages with animals on the rack
//   metabolismCageSVG(o)                a rat in a metabolism cage over a funnel and cylinder
//   cylinderSVG(o)                      a graduated cylinder with a volume read off it
//   holderSVG(o)                        a rabbit in a perspex restrainer, ear vein or rectal probe
//   balanceSVG(o)                       a top-pan animal balance showing a weight
//   meterSVG(rows, o)                   a bench instrument with an LCD readout
//   ecgStrip(o)                         a lead II trace on chart paper in the recorder
//   scoreGridSVG(rows, o)               a scored observation sheet on a clipboard
//   syringeSVG(x, y, sc, o)             a graduated syringe with a steel needle
(function (global) {
  'use strict';

  const f2 = v => (+v).toFixed(2).replace(/\.?0+$/, '') || '0';
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  // the materials, matching the animal house in Exp 21 so the modules look like one laboratory
  const IV_DEFS = `
    <linearGradient id="ivWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334155"/><stop offset=".35" stop-color="#1e293b"/><stop offset=".85" stop-color="#0f172a"/><stop offset="1" stop-color="#020617"/></linearGradient>
    <radialGradient id="ivSpot" cx=".5" cy=".3" r=".72"><stop offset="0" stop-color="#60a5fa" stop-opacity=".2"/><stop offset=".45" stop-color="#38bdf8" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <pattern id="ivTile" width="60" height="34" patternUnits="userSpaceOnUse"><rect width="59" height="33" fill="#1e293b" fill-opacity=".35" stroke="#475569" stroke-width=".8" stroke-opacity=".3"/><line x1="0" y1="0" x2="59" y2="0" stroke="#94a3b8" stroke-width=".6" stroke-opacity=".25"/></pattern>
    <linearGradient id="ivBench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e2530"/><stop offset=".25" stop-color="#141a22"/><stop offset=".7" stop-color="#0d1117"/><stop offset="1" stop-color="#06090d"/></linearGradient>
    <linearGradient id="ivBevel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94a3b8"/><stop offset=".4" stop-color="#cbd5e1"/><stop offset="1" stop-color="#334155"/></linearGradient>
    <filter id="ivSh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="5" stdDeviation="4" flood-color="#000" flood-opacity=".42"/></filter>
    <filter id="ivSh2" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity=".5"/></filter>
    <filter id="ivSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="ivGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter>
    <filter id="ivBeddingF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="3" seed="12"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .1  0 0 0 .55 0"/></filter>
    <filter id="ivPaperF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="21"/><feColorMatrix values="0 0 0 0 .7  0 0 0 0 .7  0 0 0 0 .65  0 0 0 .12 0"/></filter>
    <linearGradient id="ivSteelH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ca3af"/><stop offset=".4" stop-color="#f9fafb"/><stop offset="1" stop-color="#6b7280"/></linearGradient>
    <linearGradient id="ivSteel" x1="0" x2="1"><stop offset="0" stop-color="#6b7280"/><stop offset=".35" stop-color="#f3f4f6"/><stop offset=".55" stop-color="#d1d5db"/><stop offset="1" stop-color="#4b5563"/></linearGradient>
    <linearGradient id="ivGlass" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset=".12" stop-color="#ffffff" stop-opacity=".22"/><stop offset=".5" stop-color="#e0f2fe" stop-opacity=".14"/><stop offset=".85" stop-color="#ffffff" stop-opacity=".3"/><stop offset="1" stop-color="#bae6fd" stop-opacity=".65"/></linearGradient>
    <linearGradient id="ivTub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8f0" stop-opacity=".32"/><stop offset="1" stop-color="#cbd5e1" stop-opacity=".6"/></linearGradient>
    <linearGradient id="ivBedding" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d3a6"/><stop offset="1" stop-color="#c9a76b"/></linearGradient>
    <linearGradient id="ivPlastic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
    <radialGradient id="ivLcd" cx=".5" cy=".5" r=".8"><stop offset="0" stop-color="#c7d9b4"/><stop offset="1" stop-color="#9fb58a"/></radialGradient>
    <radialGradient id="ivContact" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="ivUrine" x1="0" x2="1"><stop offset="0" stop-color="#b45309" stop-opacity=".9"/><stop offset=".3" stop-color="#fcd34d" stop-opacity=".85"/><stop offset=".55" stop-color="#fde68a" stop-opacity=".8"/><stop offset="1" stop-color="#a16207" stop-opacity=".92"/></linearGradient>
    <linearGradient id="ivSaline" x1="0" x2="1"><stop offset="0" stop-color="#60a5fa" stop-opacity=".55"/><stop offset=".4" stop-color="#dbeafe" stop-opacity=".45"/><stop offset="1" stop-color="#3b82f6" stop-opacity=".6"/></linearGradient>
    <linearGradient id="ivTissue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6cfa8"/><stop offset=".45" stop-color="#eab690"/><stop offset="1" stop-color="#c98a63"/></linearGradient>
    <linearGradient id="ivPaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdfa"/><stop offset="1" stop-color="#f3ece2"/></linearGradient>`;

  // the room: tiled wall, bevel and epoxy bench top, as in the organ-bath stations
  function ivRoom(w, h, benchY) {
    return `<rect width="${w}" height="${benchY}" fill="url(#ivWall)"/><rect width="${w}" height="${benchY}" fill="url(#ivTile)"/><rect width="${w}" height="${benchY}" fill="url(#ivSpot)"/>
      <rect y="${benchY - 3}" width="${w}" height="6" fill="url(#ivBevel)"/>
      <rect y="${benchY + 3}" width="${w}" height="${h - benchY - 3}" fill="url(#ivBench)"/>
      <rect y="${benchY + 3}" width="${w}" height="${h - benchY - 3}" filter="url(#ivGrain)" opacity=".7"/>
      <rect y="${benchY + 4}" width="${w}" height="2" fill="#fff" opacity=".07"/>`;
  }

  function ivScene(w, h, body, o = {}) {
    const room = o.room === false ? '' : ivRoom(w, h, o.benchY ?? Math.round(h * 0.74));
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${o.max ?? w}px;display:block;border-radius:10px">
      <defs>${typeof ANI_DEFS === 'string' ? ANI_DEFS : ''}${IV_DEFS}</defs>${room}${body}</svg>`;
  }
  // kept for callers that only want the materials in their own svg
  const ivSVG = (w, h, body, o = {}) => ivScene(w, h, body, { room: false, ...o });

  const shadow = (x, y, r) => `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(r)}" ry="${f2(Math.max(4, r * 0.16))}" fill="url(#ivContact)"/>`;
  // a written cage card; it widens to whatever is on it so nothing runs off the label
  const plate = (x, y, t, sub) => {
    const w = Math.max(92, String(t).length * 4.5 + 16, String(sub || '').length * 4.3 + 16);
    return `<rect x="${f2(x - w / 2)}" y="${f2(y)}" width="${f2(w)}" height="${sub ? 30 : 19}" rx="2.5" fill="#fef3c7" stroke="#d97706" stroke-width=".9"/>
    <text x="${f2(x)}" y="${f2(y + 12.5)}" font-size="8" font-weight="700" fill="#7c2d12" text-anchor="middle">${esc(t)}</text>
    ${sub ? `<text x="${f2(x)}" y="${f2(y + 24)}" font-size="7" fill="#451a03" text-anchor="middle" font-family="JetBrains Mono">${esc(sub)}</text>` : ''}`;
  };

  // the animal itself, placed at (x, y) with its body about `len` wide
  function animalAt(kind, x, y, len, o = {}) {
    const native = kind === 'mouse' ? 42 : 80;
    const sc = len / native;
    const art = o.top ? animalTopArt({ kind, life: o.life || 'none' }) : animalSideArt({ kind, life: o.life || 'none', noTail: !!o.noTail });
    return `<g transform="translate(${f2(x)} ${f2(y)}) scale(${f2(sc * (o.flip ? -1 : 1))} ${f2(sc)})">${art}</g>`;
  }

  // ---- a polycarbonate cage seen from the front, tapering to its base ----------
  // o: {x, y, w, h, kind, n, label, badge, state, wire, len, top}
  function cageBody(o) {
    const x = o.x ?? 0, y = o.y ?? 0, w = o.w ?? 210, h = o.h ?? 140, kind = o.kind || 'rat';
    const lidH = 13, inset = 8, floor = y + h - 6;
    let bars = '';
    for (let bx = x + 4; bx < x + w + 4; bx += 7) bars += `<line x1="${f2(bx)}" y1="${y + 3}" x2="${f2(bx)}" y2="${y + lidH - 1}" stroke="#9ca3af" stroke-width="1.15"/>`;
    const tub = `${x},${y + lidH} ${x + w},${y + lidH} ${x + w - inset},${floor} ${x + inset},${floor}`;
    const bed = `${x + inset + 4},${floor - 20} ${x + w - inset - 4},${floor - 20} ${x + w - inset},${floor} ${x + inset},${floor}`;
    const n = o.n ?? 1, len = o.len ?? (kind === 'mouse' ? 56 : 84);
    const uid = 'cg' + Math.random().toString(36).slice(2, 8);
    let animals = '';
    for (let i = 0; i < n; i++) {
      // keep each animal, tail included, clear of the walls so nothing pokes through the glass
      const span = (w - 2 * inset - 12) / n, gx = x + inset + 6 + span * (i + 0.5);
      animals += animalAt(kind, gx, floor - 17, Math.min(len, span * 0.9), { top: o.top, flip: i % 2 === 1, life: o.life });
    }
    return `<g>
      ${shadow(x + w / 2, floor + 5, w / 2 + 10)}
      <polygon points="${tub}" fill="#0b1220" opacity=".42"/>
      <polygon points="${bed}" fill="url(#ivBedding)"/><polygon points="${bed}" filter="url(#ivBeddingF)"/>
      <clipPath id="${uid}"><polygon points="${x + 1},${y + lidH} ${x + w - 1},${y + lidH} ${x + w - inset - 1},${floor} ${x + inset + 1},${floor}"/></clipPath>
      <g clip-path="url(#${uid})">${animals}</g>
      ${o.state === 'writhe' ? `<path d="M${f2(x + w / 2 - 20)} ${y + 46} q10 -12 21 0" fill="none" stroke="#fb7185" stroke-width="2" stroke-linecap="round" opacity=".9"/><text x="${f2(x + w / 2)}" y="${y + 59}" font-size="8.5" fill="#fda4af" text-anchor="middle">stretching, hind limb extended</text>` : ''}
      ${o.state === 'sedate' ? `<text x="${f2(x + w / 2)}" y="${y + 50}" font-size="8.5" fill="#c4b5fd" text-anchor="middle">flattened, inactive</text>` : ''}
      <polygon points="${tub}" fill="url(#ivTub)" stroke="#cbd5e1" stroke-width="1.2"/>
      <line x1="${x + 7}" y1="${y + lidH + 5}" x2="${x + inset + 5}" y2="${floor - 5}" stroke="#fff" stroke-width="2.6" opacity=".32"/>
      <rect x="${x - 6}" y="${y}" width="${w + 12}" height="${lidH}" rx="3" fill="url(#ivSteelH)" stroke="#6b7280" stroke-width=".8"/>${bars}
      ${o.label ? plate(x + w / 2, floor + 10, o.label, o.badge) : ''}
    </g>`;
  }

  function cageSVG(o = {}) {
    const w = o.w ?? 230, h = o.h ?? 150;
    return ivScene(w + 40, h + 62, cageBody({ ...o, x: 20, y: 14, w, h }), { benchY: h + 18, max: o.max ?? (w + 40) * 1.2 });
  }

  function cageRack(cages, o = {}) {
    const cols = o.cols ?? 2, cw = o.cw ?? 230, ch = o.ch ?? 150, gap = o.gap ?? 22;
    const rows = Math.ceil(cages.length / cols);
    const W = 28 + cols * cw + (cols - 1) * gap, rowH = ch + 50;
    const H = 18 + rows * rowH;
    const body = cages.map((c, i) => cageBody({ ...o.common, ...c, x: 14 + (i % cols) * (cw + gap), y: 12 + Math.floor(i / cols) * rowH, w: cw, h: ch })).join('');
    return ivScene(W, H, body, { benchY: H - 20, max: o.max ?? Math.min(W, 760) });
  }

  // ---- graduated glass cylinder ------------------------------------------------
  function cylinderBody(o) {
    const x = o.x, y = o.y, w = o.w, h = o.h, ml = cl(o.ml || 0, 0, o.max), fh = h * (ml / o.max);
    const top = y + h - fh;
    let s = `<rect x="${x - 3}" y="${y + h}" width="${w + 6}" height="7" rx="2.5" fill="url(#ivSteel)" opacity=".9"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#0b1220" opacity=".35"/>`;
    if (fh > 1) s += `<rect x="${x + 1.5}" y="${f2(top)}" width="${w - 3}" height="${f2(fh)}" fill="url(#ivUrine)"/>
      <ellipse cx="${x + w / 2}" cy="${f2(top)}" rx="${(w - 3) / 2}" ry="2.6" fill="#fef3c7" opacity=".75"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width="1.1"/>
      <line x1="${x + 4}" y1="${y + 6}" x2="${x + 4}" y2="${y + h - 6}" stroke="#fff" stroke-width="2" opacity=".32"/>`;
    for (let i = 1; i < 8; i++) { const yy = y + h * i / 8, lng = i % 2 === 0; s += `<line x1="${x + w - (lng ? 13 : 8)}" y1="${f2(yy)}" x2="${x + w - 2.5}" y2="${f2(yy)}" stroke="#e2e8f0" stroke-width=".9" opacity=".75"/>`; }
    s += `<text x="${x + w / 2}" y="${y + h + 21}" font-size="10" fill="#e2e8f0" text-anchor="middle" font-family="JetBrains Mono">${(+ml).toFixed(o.dp ?? 1)} mL</text>`;
    return s;
  }
  function cylinderSVG(o = {}) {
    const w = o.w ?? 54, h = o.h ?? 140;
    return ivScene(w + 60, h + 60, cylinderBody({ x: 30, y: 12, w, h, ml: o.ml, max: o.max ?? 12, dp: o.dp }), { benchY: h + 20, max: o.maxw ?? 130 });
  }

  // ---- a conical collection tube on the frame, graduated, read in mL ------------
  function coneTube(x, y, w, h, ml, max, col, cap) {
    const bodyH = h * 0.72, coneH = h - bodyH, vf = cl(ml / max, 0, 1);
    // the cone holds about a fifth of the tube, so small volumes sit in the tip
    const coneV = 0.18, top = vf <= coneV
      ? y + bodyH + coneH * (1 - Math.sqrt(vf / coneV))
      : y + bodyH * (1 - (vf - coneV) / (1 - coneV));
    const outline = `M${x} ${y} L${x + w} ${y} L${x + w} ${y + bodyH} L${x + w / 2 + 2.2} ${y + h} L${x + w / 2 - 2.2} ${y + h} L${x} ${y + bodyH} Z`;
    let liq = '';
    if (vf > 0.004) {
      const wAt = yy => yy <= y + bodyH ? w : w * (1 - (yy - y - bodyH) / coneH) + 4.4;
      const wt = wAt(top), wb = w;
      liq = `<path d="M${f2(x + (w - wt) / 2)} ${f2(top)} L${f2(x + (w + wt) / 2)} ${f2(top)} L${x + w} ${y + bodyH} L${x + w / 2 + 2.2} ${y + h} L${x + w / 2 - 2.2} ${y + h} L${x} ${y + bodyH} Z"
        fill="${col}" opacity=".85" clip-rule="evenodd"/>
        <ellipse cx="${x + w / 2}" cy="${f2(top)}" rx="${f2(Math.max(2.5, wt / 2 - 1))}" ry="2" fill="#fff" opacity=".45"/>`;
      void wb;
    }
    let tk = '';
    for (let i = 1; i < 7; i++) { const yy = y + 6 + bodyH * i / 7; tk += `<line x1="${x + w - (i % 2 ? 6 : 9)}" y1="${f2(yy)}" x2="${x + w - 2}" y2="${f2(yy)}" stroke="#94a3b8" stroke-width=".7" opacity=".8"/>`; }
    return `<path d="${outline}" fill="#0b1220" opacity=".3"/>${liq}
      <path d="${outline}" fill="url(#ivGlass)" stroke="#e2e8f0" stroke-width="1"/>${tk}
      <line x1="${x + 3.5}" y1="${y + 5}" x2="${x + 3.5}" y2="${y + bodyH - 4}" stroke="#fff" stroke-width="1.8" opacity=".35"/>
      <rect x="${x - 1.5}" y="${y - 6}" width="${w + 3}" height="7" rx="2" fill="url(#ivPlastic)" stroke="#94a3b8" stroke-width=".7"/>
      <text x="${x + w / 2}" y="${y + h + 14}" font-size="8" fill="#cbd5e1" text-anchor="middle">${esc(cap)}</text>`;
  }

  // ---- metabolism cage -----------------------------------------------------------
  // A photograph of the standard cylindrical rat unit (assets/img/apparatus), with the
  // urine tube emptied in the plate so each cage can show the volume it actually
  // collected: the overlay draws the column, the meniscus and the reading.
  // The overlay's units are the plate's own 352 x 607, so these are fixed landmarks.
  const MC = { W: 352, H: 607, X0: 190, X1: 227, TOP: 392, SH: 478, TIP: 507 };
  function metabolismCageSVG(o = {}) {
    const max = o.max_ml ?? 12, ml = cl(o.ml ?? 0, 0, max);
    const resid = max * 0.1;                       // the tip residue already in the plate
    const frac = cl((ml - resid) / (max - resid), 0, 1);
    const top = MC.SH - (MC.SH - MC.TOP) * frac;
    const col = frac > 0.004 ? `
      <rect x="${MC.X0}" y="${f2(top)}" width="${MC.X1 - MC.X0}" height="${f2(MC.SH - top + 3)}" fill="#ddd79e" opacity=".88"/>
      <rect x="${MC.X0}" y="${f2(top)}" width="7" height="${f2(MC.SH - top + 3)}" fill="#fff" opacity=".3"/>
      <rect x="${MC.X1 - 6}" y="${f2(top)}" width="6" height="${f2(MC.SH - top + 3)}" fill="#8a7f38" opacity=".22"/>
      <ellipse cx="${(MC.X0 + MC.X1) / 2}" cy="${f2(top)}" rx="${(MC.X1 - MC.X0) / 2}" ry="3.4" fill="#f2eec4" opacity=".9"/>
      <ellipse cx="${(MC.X0 + MC.X1) / 2}" cy="${f2(top + 1.6)}" rx="${(MC.X1 - MC.X0) / 2 - 3}" ry="2" fill="#b9b06a" opacity=".5"/>` : '';
    const lab = o.label ? `<rect x="${MC.W / 2 - 78}" y="534" width="156" height="21" rx="4" fill="#0f172a" opacity=".82"/>
      <text x="${MC.W / 2}" y="549" font-size="12.5" fill="#e2e8f0" text-anchor="middle" font-weight="600">${esc(o.label)}</text>` : '';
    const body = `${col}
      <rect x="${MC.X1 + 10}" y="${f2(Math.min(top, MC.SH - 26))}" width="74" height="21" rx="4" fill="#0f172a" opacity=".82"/>
      <text x="${MC.X1 + 47}" y="${f2(Math.min(top, MC.SH - 26) + 15)}" font-size="13" fill="#fcd34d" text-anchor="middle" font-family="JetBrains Mono">${(+ml).toFixed(o.dp ?? 1)} mL</text>
      <line x1="${MC.X1 + 1}" y1="${f2(top)}" x2="${MC.X1 + 10}" y2="${f2(Math.min(top, MC.SH - 26) + 10)}" stroke="#fcd34d" stroke-width="1.2" opacity=".8"/>
      ${lab}`;
    return `<div style="position:relative;width:100%;max-width:${o.maxw ?? 300}px;margin:0 auto">
      <img src="../assets/img/apparatus/metabolism-cage.jpg" alt="Rat in a metabolism cage: the urine runs through the wire floor and the separating funnel into the graduated tube" style="width:100%;display:block;border-radius:10px">
      <svg viewBox="0 0 ${MC.W} ${MC.H}" style="position:absolute;inset:0;width:100%;height:100%">${body}</svg></div>`;
  }

  // ---- rabbit in a perspex restrainer ------------------------------------------
  // A photograph of the acrylic restrainer with the rectal probe (assets/img/apparatus).
  // The overlay redraws the thermometer's LCD so it shows the run's own temperature, and
  // marks the marginal ear vein when the module is taking blood rather than temperature.
  // These are fixed landmarks on the plate's own 1050 x 600.
  const RB = { W: 1050, H: 600, LX: 936, LY: 381, LW: 78, LH: 46 };
  function holderSVG(o = {}) {
    const ear = o.probe === 'ear';
    const t = String(o.temp ?? '38.9');
    const lcd = `<defs><linearGradient id="rbLcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#565848"/><stop offset=".45" stop-color="#4e5044"/><stop offset="1" stop-color="#3e4038"/></linearGradient></defs>
      <rect x="${RB.LX}" y="${RB.LY}" width="${RB.LW}" height="${RB.LH}" fill="url(#rbLcd)"/>
      <text x="951" y="417" font-size="44" font-weight="700" fill="#17180f" textLength="49" lengthAdjust="spacingAndGlyphs" font-family="JetBrains Mono, monospace">${esc(t)}</text>
      <text x="1002" y="417" font-size="12" font-weight="700" fill="#17180f" font-family="JetBrains Mono, monospace">°C</text>`;
    const vein = `<path d="M293 152 C310 128 321 110 332 92" fill="none" stroke="#fb7185" stroke-width="2.2" opacity=".95"/>
      <circle cx="293" cy="152" r="4.5" fill="#fb7185"/>
      <rect x="232" y="56" width="178" height="26" rx="5" fill="#0f172a" opacity=".85"/>
      <text x="321" y="74" font-size="15" fill="#fda4af" text-anchor="middle">marginal ear vein</text>`;
    const cap = o.label ? `<rect x="${RB.W / 2 - 190}" y="552" width="380" height="30" rx="6" fill="#0f172a" opacity=".82"/>
      <text x="${RB.W / 2}" y="572" font-size="16" fill="#e2e8f0" text-anchor="middle">${esc(o.label)}</text>` : '';
    return `<div style="position:relative;width:100%;max-width:${o.maxw ?? 560}px;margin:0 auto">
      <img src="../assets/img/apparatus/rabbit-restrainer.jpg" alt="A rabbit held in an acrylic restraining box with a rectal probe leading to a digital thermometer" style="width:100%;display:block;border-radius:10px">
      <svg viewBox="0 0 ${RB.W} ${RB.H}" style="position:absolute;inset:0;width:100%;height:100%">${lcd}${ear ? vein : ''}${cap}</svg></div>`;
  }

  // ---- top-pan animal balance ---------------------------------------------------
  function balanceSVG(o = {}) {
    const g = o.g ?? 0, kind = o.kind || 'rat';
    const W = 250, H = 196, benchY = 162;
    const body = `
      ${shadow(125, 162, 92)}
      <rect x="35" y="102" width="180" height="56" rx="8" fill="url(#ivPlastic)" stroke="#94a3b8"/>
      <rect x="45" y="130" width="160" height="24" rx="4" fill="#1f2937"/>
      <rect x="53" y="134" width="90" height="16" rx="2" fill="url(#ivLcd)"/>
      <text x="139" y="147" font-size="12" text-anchor="end" fill="#1f2d14" font-family="JetBrains Mono">${(+g).toFixed(o.dp ?? 1)}</text>
      <text x="147" y="147" font-size="7.5" fill="#cbd5e1" font-weight="700">g</text>
      <circle cx="170" cy="142" r="6.5" fill="#dc2626"/><text x="170" y="144.5" font-size="4.6" fill="#fff" text-anchor="middle" font-weight="700">TARE</text>
      <circle cx="190" cy="142" r="6.5" fill="#475569"/><text x="190" y="144.5" font-size="5" fill="#fff" text-anchor="middle" font-weight="700">ON</text>
      <rect x="62" y="96" width="126" height="8" rx="2" fill="url(#ivSteelH)"/>
      <path d="M70 36 L180 36 L172 96 L78 96 Z" fill="#0b1220" opacity=".3"/>
      ${animalAt(kind, 125, 76, kind === 'mouse' ? 56 : 80, { top: true, life: 'none' })}
      <path d="M70 36 L180 36 L172 96 L78 96 Z" fill="url(#ivTub)" stroke="#e2e8f0" stroke-width="1.4"/>
      <text x="125" y="${H - 10}" font-size="9.5" fill="#cbd5e1" text-anchor="middle">${esc(o.label || 'Animal balance, max 600 g, d = 0.1 g')}</text>`;
    return ivScene(W, H, body, { benchY, max: o.maxw ?? W });
  }

  // ---- a bench instrument with an LCD readout: rows = [[label, value, unit, colour]] ----
  function meterSVG(rows, o = {}) {
    const W = o.w ?? 290, rh = 26, H = 74 + rows.length * rh, benchY = H - 22;
    let s = `${shadow(W / 2, benchY, W / 2 - 16)}
      <rect x="14" y="14" width="${W - 28}" height="${H - 46}" rx="9" fill="url(#ivPlastic)" stroke="#94a3b8"/>
      <rect x="14" y="14" width="${W - 28}" height="14" rx="9" fill="#e2e8f0" opacity=".7"/>
      <text x="28" y="26" font-size="8" fill="#475569" font-family="JetBrains Mono" letter-spacing="1">${esc(o.title || 'READOUT')}</text>
      <rect x="24" y="32" width="${W - 48}" height="${rows.length * rh + 8}" rx="4" fill="url(#ivLcd)" stroke="#64748b" stroke-width=".9"/>`;
    rows.forEach((r, i) => {
      const y = 50 + i * rh;
      s += `<text x="34" y="${y}" font-size="9.5" fill="#33432a">${esc(r[0])}</text>
        <text x="${W - 74}" y="${y + 1}" font-size="14" fill="#16220f" text-anchor="end" font-family="JetBrains Mono">${esc(r[1])}</text>
        <text x="${W - 69}" y="${y + 1}" font-size="9" fill="#44573a" font-family="JetBrains Mono">${esc(r[2] || '')}</text>
        ${r[3] ? `<circle cx="${W - 34}" cy="${y - 10}" r="3.2" fill="${r[3]}"/>` : ''}`;
    });
    s += `<circle cx="${W - 34}" cy="26" r="4" fill="#4ade80" opacity=".9"/>`;
    return ivScene(W, H, s, { benchY, max: o.maxw ?? W });
  }

  // ---- lead II ECG on chart paper, in the recorder --------------------------------
  function ecgStrip(o = {}) {
    const W = o.w ?? 580, H = o.h ?? 182, secs = o.seconds ?? 2.4;
    const px0 = 34, py0 = 22, pw = W - 56, ph = H - 64;
    const rate = o.rate ?? 360, rr = 60 / rate;
    const base = py0 + ph * 0.62, mv = o.mv ?? 26;
    const px = t => px0 + pw * (t / secs);
    const pr = (o.pr ?? 48) / 1000, qrs = (o.qrs ?? 20) / 1000, qt = (o.qt ?? 70) / 1000, amp = o.amp ?? 0.9;
    let d = `M${px(0)} ${f2(base)}`;
    for (let k = 0; k * rr < secs; k++) {
      const t0 = k * rr + 0.04; if (t0 + qt > secs) break;
      const P = t0, Q = t0 + pr, R = Q + qrs * 0.35, Sp = Q + qrs, T = Q + qt;
      d += ` L${px(P - 0.012).toFixed(1)} ${f2(base)}`
        + ` Q${px(P).toFixed(1)} ${f2(base - 0.14 * mv)} ${px(P + 0.014).toFixed(1)} ${f2(base)}`
        + ` L${px(Q).toFixed(1)} ${f2(base)}`
        + ` L${px(Q + qrs * 0.12).toFixed(1)} ${f2(base + 0.1 * mv)}`
        + ` L${px(R).toFixed(1)} ${f2(base - amp * mv)}`
        + ` L${px(Sp - qrs * 0.08).toFixed(1)} ${f2(base + 0.22 * mv)}`
        + ` L${px(Sp).toFixed(1)} ${f2(base)}`
        + ` L${px(Q + qt * 0.45).toFixed(1)} ${f2(base)}`
        + ` Q${px(T - qt * 0.18).toFixed(1)} ${f2(base - (o.invert ? -0.3 : 0.3) * mv)} ${px(T).toFixed(1)} ${f2(base)}`;
    }
    let grid = '';
    for (let x = px0; x <= px0 + pw; x += 11.6) grid += `<line x1="${f2(x)}" y1="${py0}" x2="${f2(x)}" y2="${py0 + ph}" stroke="#e8a0a8" stroke-width="${Math.abs((x - px0) % 58) < 1 ? 0.95 : 0.4}" opacity=".75"/>`;
    for (let y = py0; y <= py0 + ph; y += 11.6) grid += `<line x1="${px0}" y1="${f2(y)}" x2="${px0 + pw}" y2="${f2(y)}" stroke="#e8a0a8" stroke-width="${Math.abs((y - py0) % 58) < 1 ? 0.95 : 0.4}" opacity=".75"/>`;
    const body = `${shadow(W / 2, H - 20, W / 2 - 24)}
      <rect x="12" y="10" width="${W - 24}" height="${H - 40}" rx="6" fill="#1f2937" stroke="#0f172a"/>
      <rect x="${px0 - 12}" y="${py0 - 8}" width="${pw + 24}" height="${ph + 16}" rx="2" fill="url(#ivPaper)" stroke="#d6cec2"/>
      <rect x="${px0 - 12}" y="${py0 - 8}" width="${pw + 24}" height="${ph + 16}" filter="url(#ivPaperF)"/>
      ${grid}
      <path d="${d}" fill="none" stroke="#111827" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M${px0 - 8} ${f2(base)} l0 ${-mv} l9 0 l0 ${mv}" fill="none" stroke="#111827" stroke-width="1.3"/>
      <rect x="12" y="${H - 32}" width="${W - 24}" height="18" rx="4" fill="url(#ivSteelH)" opacity=".55"/>
      <text x="${W - 22}" y="${H - 19}" font-size="9" fill="#1e293b" text-anchor="end" font-family="JetBrains Mono">${esc(o.label || 'Lead II')} · 1 mV · ${esc(o.speed || '100 mm/s')}</text>`;
    return ivScene(W, H, body, { room: false, max: o.maxw ?? W });
  }

  // ---- a scored observation sheet on a clipboard ---------------------------------
  function scoreGridSVG(rows, o = {}) {
    const cols = o.cols || ['0', '1', '2', '3', '4'], lw = o.lw ?? 160, cw = 30;
    const W = lw + cols.length * cw + 42, H = 78 + rows.length * 21;   // room for the last row
    let s = `<rect x="6" y="18" width="${W - 12}" height="${H - 24}" rx="6" fill="#4b3a26" stroke="#2f2317"/>
      <rect x="12" y="24" width="${W - 24}" height="${H - 36}" rx="2" fill="url(#ivPaper)" stroke="#d6cec2"/>
      <rect x="12" y="24" width="${W - 24}" height="${H - 36}" filter="url(#ivPaperF)"/>
      <rect x="${W / 2 - 34}" y="6" width="68" height="20" rx="4" fill="url(#ivSteelH)" stroke="#6b7280"/>
      <rect x="${W / 2 - 22}" y="2" width="44" height="12" rx="4" fill="url(#ivSteel)"/>
      <text x="26" y="42" font-size="8.5" fill="#6b5a44" font-family="JetBrains Mono" letter-spacing=".5">${esc(o.title || 'OBSERVATION SCORE 0–4')}</text>`;
    cols.forEach((c, j) => { s += `<text x="${lw + j * cw + cw / 2}" y="56" font-size="8.5" fill="#6b5a44" text-anchor="middle">${esc(c)}</text>`; });
    rows.forEach((r, i) => {
      const y = 60 + i * 21;
      s += `<text x="26" y="${y + 13}" font-size="9.5" fill="#2b2419">${esc(r[0])}</text>
        <line x1="22" y1="${y + 18}" x2="${W - 22}" y2="${y + 18}" stroke="#ded5c7" stroke-width=".7"/>`;
      cols.forEach((c, j) => {
        const cx = lw + j * cw + cw / 2, on = String(r[1]) === String(j);
        s += `<rect x="${cx - 9}" y="${y + 2}" width="18" height="14" rx="2" fill="none" stroke="#c3b8a6" stroke-width=".9"/>`;
        if (on) s += `<path d="M${cx - 6} ${y + 9} l4 4 l8 -9" fill="none" stroke="${o.color || '#1d4ed8'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      });
    });
    return ivScene(W, H, s, { room: false, max: o.maxw ?? W });
  }

  // ---- ligated gut sacs hanging in beakers of aerated Ringer ---------------------
  // A photograph of the four suspended sacs after an hour (assets/img/apparatus); the
  // overlay carries each run's own weight gain under its beaker.
  // sacs: [{label, gain}] in the plate's order — Ringer, MgSO4, mannitol, NaCl.
  const GS_X = [128, 365, 600, 835];
  function gutSacRack(sacs, o = {}) {
    const chips = sacs.slice(0, 4).map((s, i) => {
      const x = GS_X[i] ?? (1000 * (i + 0.5) / sacs.length);
      return `<rect x="${f2(x - 58)}" y="452" width="116" height="52" rx="7" fill="#111c2e" opacity=".92" stroke="#334155" stroke-width="1"/>
        <text x="${f2(x)}" y="474" font-size="19" fill="#fcd34d" text-anchor="middle" font-family="JetBrains Mono">+${fx(s.gain, 1)}%</text>
        <text x="${f2(x)}" y="495" font-size="15" fill="#e2e8f0" text-anchor="middle">${esc(s.label)}</text>`;
    }).join('');
    return `<div style="position:relative;width:100%;max-width:${o.maxw ?? 660}px;margin:0 auto">
      <img src="../assets/img/apparatus/gut-sacs.jpg" alt="Four ligated frog gut sacs suspended in beakers of frog Ringer; the sacs filled with magnesium sulphate and mannitol are visibly distended" style="width:100%;display:block;border-radius:10px">
      <svg viewBox="0 0 1000 545" style="position:absolute;inset:0;width:100%;height:100%">${chips}</svg></div>`;
  }

  // ---- a graduated syringe with a steel needle -----------------------------------
  function syringeSVG(x, y, sc = 1, o = {}) {
    const fill = cl(o.fill ?? 1, 0, 1), bw = 78;
    let ticks = '';
    for (let i = 1; i < 8; i++) ticks += `<line x1="${f2(i * bw / 8)}" y1="-7" x2="${f2(i * bw / 8)}" y2="${i % 2 ? -4 : -2}" stroke="#64748b" stroke-width=".7"/>`;
    return `<g transform="translate(${f2(x)} ${f2(y)}) rotate(${o.rot || 0}) scale(${f2(sc)})" filter="url(#ivSh2)">
      <rect x="0" y="-7.5" width="${bw}" height="15" rx="3" fill="#0b1220" opacity=".25"/>
      <rect x="1" y="-6.5" width="${f2((bw - 2) * fill)}" height="13" fill="${o.color || '#7dd3fc'}" opacity=".75"/>
      <rect x="0" y="-7.5" width="${bw}" height="15" rx="3" fill="url(#ivGlass)" stroke="#cbd5e1" stroke-width="1"/>${ticks}
      <rect x="${f2((bw - 2) * fill)}" y="-8" width="5" height="16" rx="1.5" fill="#1f2937"/>
      <rect x="${f2((bw - 2) * fill + 5)}" y="-2" width="${f2(bw * 0.34 - bw * 0.3 * fill)}" height="4" fill="url(#ivSteel)"/>
      <rect x="${f2((bw - 2) * fill + 5 + bw * 0.34 - bw * 0.3 * fill)}" y="-10" width="4.5" height="20" rx="1.5" fill="#475569"/>
      <path d="M0 -4 L-10 -1.6 L-10 1.6 L0 4 Z" fill="url(#ivSteelH)"/>
      <rect x="-34" y="-1.3" width="24" height="2.6" fill="url(#ivSteel)"/><path d="M-42 0 l8 -2.2 l0 4.4 Z" fill="#cbd5e1"/>
      ${o.label ? `<text x="${bw / 2}" y="22" font-size="9" fill="#cbd5e1" text-anchor="middle">${esc(o.label)}</text>` : ''}</g>`;
  }

  Object.assign(global, { gutSacRack, ivScene, ivSVG, ivRoom, animalAt, cageSVG, cageRack, cageBody, metabolismCageSVG, cylinderSVG, cylinderBody, holderSVG, balanceSVG, meterSVG, ecgStrip, scoreGridSVG, syringeSVG, ivShadow: shadow, ivPlate: plate });
})(window);
