// The dissection station of an organ-bath practical: the animal supine on the wax board, the
// instrument tray, the petri dish of salt solution and the close-up of the isolated tissue.
// The student confirms death, pins the paws, lifts the abdominal wall, cuts along the midline by
// dragging, reflects both flaps, finds and excises the organ, carries it to the dish, trims it,
// cuts a measured piece and ties a thread to each end.
// Taken from the module 14/15 bench so every organ-bath practical isolates its tissue the same way.
// A module sets DB.cfg (its own viscera drawing and organ clicks) and calls DB.scene(), DB.act(),
// DB.dyn(), DB.ctx(), DB.steps(), DB.onStation(); pointer drag goes to DB.down/move/up.
// Needs lab-core.js, lab-bench.js and invivo-bench.js (say, lbl, tag, room).
(function () {
  const DB = window.DB = { cfg: null };
  const C = (k, d) => { const v = DB.cfg ? DB.cfg[k] : undefined; return v === undefined ? d : v; };
  const f2 = v => Math.round(v * 100) / 100;
  const ORG = () => C('organ', 'ileum');
  const PSSN = () => C('pss', 'Tyrode');
  const ready = () => DB.cfg.pssReady ? DB.cfg.pssReady() : true;
  const G = () => S.gp;
  const TOOLS = () => C('tools', { forceps: 'forceps', scissors: 'fine scissors', pins: 'dissecting pins', thread: 'cotton thread' });

  DB.fresh = () => ({
    gp: {
      n: 1, view: 'animal', tool: null, eye: false, chest: false, pins: [0, 0, 0, 0], lifted: false, cutN: 0,
      cut: 0, cutPath: [], flaps: [0, 0], found: false, seg: null, excised: false, held: false,
      inDish: false, mes: false, musc: 0, flushed: C('flush', false) ? 0 : 2, flushT: -99,
      piece: false, pieceFlags: [], ties: [0, 0], squeezed: 0,
      lig: false, nick: false, cann: false, tied: false
    }
  });

  // ---------------------------------------------------------------- curve helpers (guts, horns)
  const bz = (P, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]); };
  const bzT = (P, t) => { const u = 1 - t; return [0, 1].map(i => 3 * u * u * (P[1][i] - P[0][i]) + 6 * u * t * (P[2][i] - P[1][i]) + 3 * t * t * (P[3][i] - P[2][i])); };
  const segD = segs => `M${segs[0][0][0]} ${segs[0][0][1]} ` + segs.map(P => `C${P[1][0]} ${P[1][1]} ${P[2][0]} ${P[2][1]} ${P[3][0]} ${P[3][1]}`).join(' ');
  function along(segs, n, t0 = 0, t1 = 1) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const g = t0 + (t1 - t0) * (n === 1 ? 0.5 : i / (n - 1)), k = Math.min(segs.length - 1, Math.floor(g * segs.length)), t = g * segs.length - k;
      const p = bz(segs[k], t), d = bzT(segs[k], t), L = Math.hypot(d[0], d[1]) || 1;
      out.push({ x: p[0], y: p[1], tx: d[0] / L, ty: d[1] / L });
    }
    return out;
  }
  const tube = (d, w, body, edge, extra = '') => `<path d="${d}" fill="none" stroke="${edge}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round" ${extra}/><path d="${d}" fill="none" stroke="${body}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/><path d="${d}" fill="none" stroke="#fff" stroke-width="${Math.max(1.2, w * 0.22)}" stroke-linecap="round" opacity=".32" transform="translate(-${w * 0.18} -${w * 0.2})" ${extra}/>`;
  DB.bz = bz; DB.segD = segD; DB.along = along; DB.tube = tube;

  // ---------------------------------------------------------------- the animal on the board
  const BODY = 'M500 56 C530 56 556 72 566 98 C574 120 572 140 564 156 C598 168 626 204 636 252 C648 314 644 398 620 446 C598 486 552 502 500 502 C448 502 402 486 380 446 C356 398 352 314 364 252 C374 204 402 168 436 156 C428 140 426 120 434 98 C444 72 470 56 500 56 Z';
  const VEN = 'M500 100 C522 100 538 116 543 142 C576 164 602 206 610 256 C620 316 616 392 596 432 C578 466 544 478 500 478 C456 478 422 466 404 432 C384 392 380 316 390 256 C398 206 424 164 457 142 C462 116 478 100 500 100 Z';
  const CAV = 'M500 238 C556 238 600 264 608 318 C616 380 596 444 548 462 C520 470 480 470 452 462 C404 444 384 380 392 318 C400 264 444 238 500 238 Z';
  DB.CAV = CAV;
  // A module may put a real photograph of the animal on the board instead of the drawing:
  // cfg.photo is a sprite in static/assets/img/animals (tools/animal-photos). PHOTO holds its box on
  // the board and where the paws and the belly fall in it, so the pins, the incision and the open
  // abdomen land on the real animal.
  const IMG_BASE = new URL('../img/animals/', document.currentScript.src).href;
  // cfg.dishPhoto.organ = { name, ar }: the organ alone, cut out of the module's photograph and lying level
  // (ar = its length over its width). It stands in for the drawn tissue wherever a loose piece is shown.
  const organPic = () => { const P = C('dishPhoto', null); return P && P.organ ? P.organ : null; };
  DB.organPic = organPic;
  // the organ picture, len long, centred on (cx, cy) and turned by rot degrees
  DB.organImg = (cx, cy, len, rot, wide) => { const O = organPic(), h = wide || len / O.ar; return `<image x="${f2(cx - len / 2)}" y="${f2(cy - h / 2)}" width="${f2(len)}" height="${f2(h)}" preserveAspectRatio="none" decoding="sync" href="${IMG_BASE}${O.name}.webp?v=1"${rot ? ` transform="rotate(${rot} ${f2(cx)} ${f2(cy)})"` : ''}/>`; };
  const PHOTO = {
    'rat-supine': { x: 379, y: 64, w: 242, h: 518, paws: [[404, 225], [595, 225], [407, 484], [592, 484]], head: [500, 96], chest: [500, 200], cut: [245, 465], abd: [500, 355, 0.8] }
  };
  // the second photograph: the same animal with both flaps reflected and pinned, the thorax and the
  // abdomen open. It replaces the drawn flaps and cavity, and cav gives the abdominal cavity in it,
  // so a module's own viscera are drawn into the real opening.
  const PHOTO_OPEN = {
    'rat-open': { x: 338, y: 64, w: 325, h: 518, cav: [426, 292, 146, 176] },
    // the plate in which the uterus itself is exposed: raw means the module draws in board coordinates
    'rat-open-uterus': { x: 386, y: 106, w: 229, h: 457, raw: true }
  };
  const phO = () => (DB.cfg && DB.cfg.photoOpen && PHOTO_OPEN[DB.cfg.photoOpen]) ? PHOTO_OPEN[DB.cfg.photoOpen] : null;
  // The dissection photographed stage by stage in one frame: the animal closed on the tray, the skin
  // reflected and pinned, the abdominal wall opened with the viscera in place, and the gut reflected
  // to show what lies behind it. A module sets cfg.board = true and the plate changes as the student
  // works, so nothing on the board is drawn: the pictures are the dissection.
  const PLATE = { x: 359.5, y: 30, w: 281, h: 500 };             // the tray, in board coordinates
  // one entry per species: the four plates in order, and where the animal's paws, head, belly and
  // opening fall in that frame. Where a species was photographed at fewer stages a plate repeats.
  const BOARDS = {
    rat: {
      stages: ['bd-closed', 'bd-skin', 'bd-open', 'bd-deep'],
      paws: [[450, 211], [550, 211], [430, 405], [570, 405]],   // fore left / right, hind left / right
      head: [500, 114], chest: [500, 196], cut: [215, 385],
      cav: [455, 185, 90, 180]                                  // the opening in bd-open / bd-deep
    },
    rabbit: {
      // closed and skin are composed from the photographs (tools/animal-photos/compose_rabbit.py)
      stages: ['bd-rabbit-closed', 'bd-rabbit-skin', 'bd-rabbit-open', 'bd-rabbit-deep'],
      paws: [[407, 201], [585, 200], [418, 474], [582, 474]],
      head: [497, 130], chest: [500, 205], cut: [235, 385], cav: [455, 190, 90, 190],
      pinsTo: 2                                                 // the paws lie in the same place up to this plate, and it shows no paw pins of its own
    },
    'guinea pig': {
      // closed, skin reflected (muscle wall intact), abdomen open with the gut in place, gut reflected
      stages: ['bd-gp-closed', 'bd-gp-skin', 'bd-gp-gut', 'bd-gp-open'],
      paws: [[415, 258], [579, 258], [429, 483], [568, 483]],     // the paws in bd-gp-closed, the only plate without its own pins
      head: [500, 110], chest: [500, 210], cut: [250, 380], cav: [458, 200, 84, 170],
      inset: [0.053, 0.05]                                      // white margin above and below the tray in this photograph
    },
    frog: {
      stages: ['bd-frog-closed', 'bd-frog-closed', 'bd-frog-open', 'bd-frog-open'],
      paws: [[417, 186], [561, 186], [407, 472], [557, 472]],
      head: [500, 110], chest: [500, 178], cut: [206, 298], cav: [455, 175, 90, 180]
    }
  };
  // cfg.board is true (the rat) or the name of one of these species
  const bd = () => { const b = DB.cfg && DB.cfg.board; if (!b) return null; const B = BOARDS[b === true ? 'rat' : b]; return B ? Object.assign({ plate: PLATE }, B) : null; };
  const GUT_ORGAN = /ileum|jejunum|duoden|intestin|colon/i;
  // which plate the board shows now: the dissection as far as the student has taken it
  function boardStage() {
    const g = G();
    if (!(g.flaps[0] && g.flaps[1])) return 0;
    if (!g.musc) return 1;
    // the last plate shows the abdomen without its gut. For organs behind the gut (uterus, fundus,
    // anococcygeus) it comes once the gut is moved aside; when the organ IS the gut (ileum, jejunum)
    // the intestine stays in view until it has been cut out, and only then is the abdomen empty
    return (GUT_ORGAN.test((DB.cfg && DB.cfg.organ) || '') ? g.excised : g.found) ? 3 : 2;
  }
  // maps the 232 x 232 drawn cavity box (384..616, 238..470) onto the photograph's real opening
  function cavTf() {
    if (bd()) return { k: 1, tx: 0, ty: 0 };                    // on the board a module draws in board coordinates
    const O = phO(); if (!O) return null;
    if (O.raw) return { k: 1, tx: 0, ty: 0 };
    const [cx, cy, cw, chh] = O.cav, k = Math.min(cw / 232, chh / 232);
    return { k, tx: cx + cw / 2 - 500 * k, ty: cy + chh / 2 - 354 * k };
  }
  DB.mapPt = p => { const T = cavTf(); return T ? [p[0] * T.k + T.tx, p[1] * T.k + T.ty] : p; };
  const ph = () => (DB.cfg && DB.cfg.photo && PHOTO[DB.cfg.photo]) ? PHOTO[DB.cfg.photo] : null;
  const PIN_AT_DRAWN = [[356, 224], [644, 224], [374, 496], [626, 496]];
  const pinAt = () => { const B = bd(); if (B) return B.paws; const P = ph(); return P ? P.paws : PIN_AT_DRAWN; };
  const cutRange = () => { const B = bd(); if (B) return B.cut; const P = ph(); return P ? P.cut : [230, 476]; };
  const CUT_TOL_D = 34, CUT_TOL_M = 42, CUT_W0 = 500 - CUT_TOL_D;   // how near the midline the scissors must stay
  const PIN_C = ['#dc2626', '#2563eb', '#16a34a', '#eab308'];
  const coat = () => C('coat', 'ginger');
  const furBody = () => coat() === 'albino' ? '#f7f4f1' : 'url(#ginger)';
  const furEdge = () => coat() === 'albino' ? '#c9bdb4' : '#3b2414';
  function limb(d, w) {
    const alb = coat() === 'albino';
    return `<path d="${d}" fill="none" stroke="${alb ? '#d8cbc2' : '#3b2414'}" stroke-width="${w + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${alb ? '#f4efe9' : '#a5622a'}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w * 0.4}" stroke-linecap="round" opacity=".5" transform="translate(1 2)"/>`;
  }
  function paw(x, y, dir, n, len) {
    let s = `<ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="url(#pinkSkin)" stroke="#a16a62" stroke-width=".8"/>`;
    for (let i = 0; i < n; i++) {
      const a = dir * (n === 3 ? [-35, 0, 35][i] : [-45, -15, 15, 45][i]) * Math.PI / 180;
      const bx = Math.sin(a) * len, by = Math.cos(a) * len * (y > 300 ? 1 : -1);
      s += `<line x1="${x}" y1="${y}" x2="${x + bx}" y2="${y + by}" stroke="#e7b3aa" stroke-width="5" stroke-linecap="round"/><circle cx="${x + bx * 1.12}" cy="${y + by * 1.12}" r="2" fill="#3f2a22"/>`;
    }
    return s;
  }
  const flapT = (d, id) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#9c3a3f" stroke="#5b1a1e"/><g clip-path="url(#${id})"><rect x="340" y="220" width="320" height="270" filter="url(#musF)"/></g><path d="${d}" fill="none" stroke="#5b1a1e"/>`;
  const pin = (x, y, c) => `<g filter="url(#sh2)"><line x1="${x}" y1="${y}" x2="${x + 4}" y2="${y - 22}" stroke="#d1d5db" stroke-width="1.6"/><circle cx="${x + 4}" cy="${y - 23}" r="4.5" fill="${c}"/><circle cx="${x + 3}" cy="${y - 24.5}" r="1.4" fill="#fff" opacity=".7"/></g>`;

  DB.scene = function () {
    const g = G(), A = C('animal', {});
    // data-side-dock: bench-fit.js puts the controls in the empty wall on the left; the board starts at x = 150, so the
    // controls may reach that far into the drawing, which stays centred
    let s = '<g data-side-dock="left" data-side-free="150"></g>' + room(520);
    s += `<rect x="150" y="30" width="700" height="500" rx="18" fill="url(#steelH)" filter="url(#sh)"/>
      <rect x="166" y="44" width="668" height="472" rx="12" fill="url(#wax)"/>
      <rect x="166" y="44" width="668" height="472" rx="12" filter="url(#grain)" opacity=".9"/>
      ${[[230, 90], [770, 120], [260, 470], [760, 450], [700, 80], [300, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#000" opacity=".5"/>`).join('')}`;
    s += `<g id="gpG"></g>`;
    // instrument tray
    const tk = Object.keys(TOOLS());
    s += `<g><rect x="868" y="40" width="122" height="${64 + tk.length * 68}" rx="10" fill="#e5e7eb" stroke="#9ca3af" filter="url(#sh)"/>
      ${lbl(929, 60, 'Instruments', { s: 10, w: 700, c: '#334155' })}`;
    tk.forEach((k, i) => {
      const y = 70 + i * 68;
      s += `<g class="hot" data-act="tool:${k}"><rect x="878" y="${y}" width="102" height="64" rx="6" fill="#fff" opacity=".01"/>${toolArt(k, y)}${lbl(929, y + 56, TOOLS()[k].length > 18 ? TOOLS()[k].slice(0, 17) + '…' : TOOLS()[k].charAt(0).toUpperCase() + TOOLS()[k].slice(1), { s: 9 })}</g>`;
    });
    s += `<g id="toolHalo"></g></g>`;
    if (g.view === 'animal') {
      s += `<g class="hot" data-act="dish" filter="url(#sh)">
        <ellipse cx="929" cy="470" rx="58" ry="30" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="2"/>
        <ellipse id="dishLiq" cx="929" cy="472" rx="50" ry="24" fill="#cfeaf5" opacity="0"/>
        <ellipse cx="929" cy="466" rx="56" ry="27" fill="none" stroke="#fff" stroke-opacity=".5"/><g id="dishTissue"></g>
      </g>${lbl(929, 518, `Petri dish (${PSSN()})`, { c: '#cbd5e1' })}`;
      s += lbl(184, 66, `${A.name || 'Animal'} no. <tspan id="gpNo">${g.n}</tspan>`, { a: 'start', c: '#e7e5e4', s: 11 })
        + lbl(184, 81, A.sub || '', { a: 'start', c: '#a8a29e', s: 9, w: 500 })
        + lbl(184, 94, A.note || 'humanely killed by animal-house staff (CCSEA)', { a: 'start', c: '#a8a29e', s: 9, w: 500 });
    } else {
      s += `<g class="hot" data-act="view:animal">${tag(929, 470, '◀ back to the animal', '#334155')}</g>`;
      s += lbl(184, 66, `Petri dish: ${ORG()} in ${PSSN()} (close-up)`, { a: 'start', c: '#e7e5e4', s: 11 });
    }
    s += `<rect id="dragPad" x="0" y="0" width="0" height="0" fill="none"/>`;
    return s;
  };
  function toolArt(k, y) {
    if (k === 'forceps') return `<path d="M888 ${y + 30} L966 ${y + 26} L970 ${y + 30} L966 ${y + 34} Z" fill="url(#steelH)" stroke="#6b7280"/><path d="M888 ${y + 30} L966 ${y + 38} L970 ${y + 34}" fill="url(#steelH)" stroke="#6b7280"/>`;
    if (k === 'scissors') return `<circle cx="896" cy="${y + 20}" r="8" fill="none" stroke="#475569" stroke-width="3"/><circle cx="896" cy="${y + 40}" r="8" fill="none" stroke="#475569" stroke-width="3"/><path d="M903 ${y + 24} L970 ${y + 34} L903 ${y + 36} Z" fill="url(#steelH)" stroke="#6b7280"/>`;
    if (k === 'pins') return [0, 1, 2, 3, 4].map(i => `<line x1="${898 + i * 16}" y1="${y + 14}" x2="${898 + i * 16}" y2="${y + 42}" stroke="#9ca3af" stroke-width="1.6"/><circle cx="${898 + i * 16}" cy="${y + 14}" r="4" fill="${PIN_C[i % 4]}"/>`).join('');
    if (k === 'thread') return `<rect x="910" y="${y + 12}" width="38" height="28" rx="4" fill="#f5f5f4" stroke="#a8a29e"/>${[0, 1, 2, 3, 4, 5].map(i => `<line x1="912" x2="946" y1="${y + 15 + i * 4}" y2="${y + 15 + i * 4}" stroke="#d6d3d1"/>`).join('')}`;
    if (k === 'syringe') return `<rect x="890" y="${y + 18}" width="60" height="13" rx="2" fill="url(#glass)" stroke="#64748b"/><rect x="892" y="${y + 20}" width="44" height="9" fill="#bfdbfe" opacity=".85"/><rect x="950" y="${y + 21}" width="14" height="7" fill="#e5e7eb" stroke="#9ca3af"/><rect x="964" y="${y + 16}" width="5" height="17" rx="1" fill="#9ca3af"/><line x1="876" y1="${y + 24}" x2="890" y2="${y + 24}" stroke="#cbd5e1" stroke-width="2.4"/>`;
    // a Syme's cannula: a short glass tube with a bulb and a side arm, filled with Ringer
    if (k === 'cannula') return `<path d="M894 ${y + 26} L938 ${y + 26} L938 ${y + 18} L958 ${y + 26} L938 ${y + 34} L938 ${y + 26}" fill="none" stroke="#94a3b8" stroke-width="1"/>`
      + `<rect x="896" y="${y + 20}" width="46" height="13" rx="3" fill="url(#glass)" stroke="#64748b"/><rect x="898" y="${y + 22}" width="30" height="9" rx="2" fill="#bae6fd" opacity=".8"/>`
      + `<circle cx="950" cy="${y + 26}" r="8" fill="url(#glass)" stroke="#64748b"/><circle cx="950" cy="${y + 27}" r="5" fill="#bae6fd" opacity=".7"/>`
      + `<path d="M890 ${y + 26} l6 -3 v6 Z" fill="#94a3b8"/>`;
    return `<rect x="900" y="${y + 18}" width="58" height="14" rx="3" fill="url(#steelH)" stroke="#6b7280"/>`;
  }

  DB.dyn = function () {
    const el = $('gpG'); if (!el) return;
    const g = G();
    el.innerHTML = g.view === 'dish' ? dishView() : animalView();
    const dish = $('dishLiq'); if (dish) dish.setAttribute('opacity', ready() ? .7 : 0);
    const dt = $('dishTissue');
    if (dt) dt.innerHTML = g.inDish && organPic() ? DB.organImg(929, 470, 62, 12) : g.inDish ? `<path d="M902 472 Q916 462 930 470 Q944 478 956 466" fill="none" stroke="${C('tissueBody', '#e8b5a6')}" stroke-width="7" stroke-linecap="round"/>` : '';
    const th = $('toolHalo');
    if (th) { const i = Object.keys(TOOLS()).indexOf(g.tool); th.innerHTML = i < 0 ? '' : `<rect x="876" y="${68 + i * 68}" width="106" height="66" rx="7" fill="none" stroke="#f59e0b" stroke-width="2.5"/>`; }
  };
  DB.onStation = () => DB.dyn();

  // the animal itself: a photograph when the module gives one, otherwise the drawing
  function bodyArt() {
    const P = ph(), g = G(), alb = coat() === 'albino', B = bd();
    if (B) {
      const pl = B.plate, st = boardStage();
      // every stage is the same frame, so the plates change under the student without the board moving
      const cl = B.inset ? `<clipPath id="bdTray"><rect x="${pl.x}" y="${pl.y + pl.h * B.inset[0]}" width="${pl.w}" height="${pl.h * (1 - B.inset[0] - B.inset[1])}" rx="14"/></clipPath>` : '';
      return `${cl}<g${cl ? ' clip-path="url(#bdTray)"' : ''}>${B.stages.map((n, i) => `<image x="${pl.x}" y="${pl.y}" width="${pl.w}" height="${pl.h}" preserveAspectRatio="none" decoding="sync" href="${IMG_BASE}${n}.webp?v=1" opacity="${i === st ? 1 : 0}"/>`).join('')}</g>
        <g class="hot" data-act="eye"><circle cx="${B.head[0]}" cy="${B.head[1]}" r="22" fill="#fff" opacity="0"/></g>
        ${g.eye ? `<circle cx="${B.head[0]}" cy="${B.head[1]}" r="18" fill="none" stroke="#f59e0b" stroke-width="1.6" opacity=".8"/>` : ''}`;
    }
    if (P) {
      if (g.flaps[0] && g.flaps[1] && phO()) return `<clipPath id="gpBoard"><rect x="166" y="44" width="668" height="472" rx="12"/></clipPath>
        <g class="hot" data-act="eye"><circle cx="${P.head[0]}" cy="${P.head[1]}" r="26" fill="#fff" opacity="0"/></g>`;
      const url = `${IMG_BASE}${DB.cfg.photo}.webp?v=1`;
      return `<clipPath id="gpBoard"><rect x="166" y="44" width="668" height="472" rx="12"/></clipPath>
        <g clip-path="url(#gpBoard)"><ellipse cx="500" cy="${P.y + P.h * .55}" rx="${P.w * .62}" ry="${P.h * .44}" fill="#000" opacity=".34" filter="url(#blur3)"/>
        <image x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" preserveAspectRatio="none" decoding="sync" href="${url}"/></g>
        <g class="hot" data-act="eye"><circle cx="${P.head[0]}" cy="${P.head[1]}" r="26" fill="#fff" opacity="0"/></g>
        ${g.eye ? `<circle cx="${P.head[0]}" cy="${P.head[1]}" r="20" fill="none" stroke="#f59e0b" stroke-width="1.6" opacity=".8"/>` : ''}`;
    }
    let s = '';
    s += limb('M446 200 C416 206 386 214 362 222', 26) + limb('M554 200 C584 206 614 214 638 222', 26);
    s += limb('M424 436 C408 456 394 474 380 490', 32) + limb('M576 436 C592 456 606 474 620 490', 32);
    s += paw(356, 224, -1, 4, 14) + paw(644, 224, 1, 4, 14) + paw(374, 496, -1, 3, 19) + paw(626, 496, 1, 3, 19);
    s += `<clipPath id="gpBodyClip"><path d="${BODY}"/></clipPath>`;
    s += `<path d="${BODY}" fill="${furBody()}" stroke="${furEdge()}" stroke-width="2"/>`;
    s += `<g clip-path="url(#gpBodyClip)">${alb ? '' : `<ellipse cx="380" cy="300" rx="34" ry="70" fill="url(#darkFur)"/><ellipse cx="626" cy="380" rx="30" ry="60" fill="url(#darkFur)"/><ellipse cx="440" cy="80" rx="40" ry="30" fill="url(#darkFur)"/>`}
      <rect x="350" y="50" width="300" height="460" filter="url(#${alb ? 'furL' : 'furD'})" opacity="${alb ? .8 : .9}"/></g>`;
    s += `<clipPath id="gpVenClip"><path d="${VEN}"/></clipPath>`;
    s += `<path d="${VEN}" fill="${alb ? '#fdfbf9' : 'url(#venter)'}"/><g clip-path="url(#gpVenClip)"><rect x="380" y="96" width="240" height="390" filter="url(#furL)" opacity=".95"/><rect x="380" y="96" width="240" height="390" filter="url(#furD)" opacity="${alb ? .06 : .18}"/><ellipse cx="470" cy="300" rx="40" ry="110" fill="#fff" opacity=".18" filter="url(#blur3)"/></g>`;
    s += `<path d="M438 126 C414 110 398 124 404 142 C410 156 428 152 438 140 Z" fill="${alb ? '#f3cfc6' : '#c99a8a'}" stroke="#a4706a"/><path d="M562 126 C586 110 602 124 596 142 C590 156 572 152 562 140 Z" fill="${alb ? '#f3cfc6' : '#c99a8a'}" stroke="#a4706a"/>`;
    const eye = alb ? '#b91c1c' : 'url(#eyeG)';
    s += `<g class="hot" data-act="eye"><ellipse cx="447" cy="104" rx="9" ry="7.5" fill="${eye}" stroke="#5b1a1e"/><ellipse cx="444" cy="101" rx="2.6" ry="2" fill="#fff" opacity=".7"/></g><ellipse cx="553" cy="104" rx="9" ry="7.5" fill="${eye}" stroke="#5b1a1e"/><ellipse cx="550" cy="101" rx="2.6" ry="2" fill="#fff" opacity=".7"/>`;
    s += `<path d="M489 66 Q500 58 511 66 Q509 75 500 77 Q491 75 489 66 Z" fill="url(#pinkSkin)" stroke="#9d5f57"/><path d="M494 67 l3 3 M506 67 l-3 3" stroke="#5b2a24" stroke-width="1.6" stroke-linecap="round"/><path d="M500 77 L500 85 M488 88 Q500 95 512 88" fill="none" stroke="#8a5a4e" stroke-width="1.2"/>`;
    s += [[-1, 68], [-1, 80], [-1, 92], [1, 68], [1, 80], [1, 92]].map(([d, y]) => `<path d="M${500 + d * 12} 82 Q${500 + d * 40} ${y - 2} ${500 + d * 68} ${y + 4}" fill="none" stroke="#e5e7eb" stroke-width=".7" opacity=".85"/>`).join('');
    return s;
  }
  function animalView() {
    const g = G(), open = g.flaps[0] && g.flaps[1], P = ph(), B = bd(), real = P || B;
    let s = real ? '' : `<ellipse cx="500" cy="300" rx="170" ry="236" fill="#000" opacity=".3" filter="url(#blur3)"/>`;
    if (!real && C('tail', false)) s += `<path d="M500 500 C498 530 492 548 486 556" fill="none" stroke="#d8c3b8" stroke-width="15" stroke-linecap="round"/><path d="M500 500 C498 530 492 548 486 556" fill="none" stroke="#f0ded5" stroke-width="9" stroke-linecap="round"/>`;
    s += bodyArt();
    // incision, flaps, open abdomen. On a photograph the real animal is narrower than the drawing,
    // so the whole abdomen (flaps, cavity and the module's viscera) is scaled about the belly.
    const [cy0, cy1] = cutRange(), abd = P ? `transform="translate(${P.abd[0]} ${P.abd[1]}) scale(${P.abd[2]}) translate(-500 -354)"` : '';
    if (!open) {
      if (g.cutPath.length) s += g.cutPath.map(([a, b]) => `<line x1="500" x2="500" y1="${a}" y2="${b}" stroke="#7f1d1d" stroke-width="${B ? 2 : 2.6}" stroke-linecap="round" opacity="${B ? .85 : 1}"/>`).join('');
      if (g.lifted && !g.cut) s += `<g transform="translate(0 ${cy1 - 468})"><path d="M488 468 Q500 452 512 468" fill="#f1e5cc" stroke="#a8925a"/><path d="M492 450 L500 466 L508 450" fill="none" stroke="#9ca3af" stroke-width="2.5"/></g>`;
      if (!B && (g.flaps[0] || g.flaps[1])) s += `<g ${abd}>`
        + (g.flaps[0] ? `<path d="M500 240 L466 244 Q440 350 466 460 L500 462 Z" fill="#6b1d22"/>` + flapT('M466 244 Q404 350 466 460 L446 460 Q382 350 446 244 Z', 'fl0') : '')
        + (g.flaps[1] ? `<path d="M500 240 L534 244 Q560 350 534 460 L500 462 Z" fill="#6b1d22"/>` + flapT('M534 244 Q596 350 534 460 L554 460 Q618 350 554 244 Z', 'fl1') : '') + `</g>`;
    } else if (B) {
      // the plate already shows the opened animal: the module adds labels only, never a drawing
      if (g.musc) s += DB.cfg.visceraOver ? DB.cfg.visceraOver(g) : '';
      if (g.excised && !g.held && !g.inDish) s += excisedArt();
    } else if (phO()) {
      const O = phO(), T = cavTf();
      s += `<g clip-path="url(#gpBoard)"><image x="${O.x}" y="${O.y}" width="${O.w}" height="${O.h}" preserveAspectRatio="none" decoding="sync" href="${IMG_BASE}${DB.cfg.photoOpen}.webp?v=1"/></g>`;
      s += `<g transform="translate(${f2(T.tx)} ${f2(T.ty)}) scale(${f2(T.k)})">${DB.cfg.viscera ? DB.cfg.viscera(g) : ''}</g>`;
    } else s += `<g ${abd}>${abdomen()}</g>`;
    if (!(open && (phO() || B)) || (B && boardStage() <= (B.pinsTo || 0))) g.pins.forEach((p, i) => { if (p) s += pin(pinAt()[i][0], pinAt()[i][1], PIN_C[i]); });
    const ch = B ? B.chest : P ? P.chest : [500, 198];
    s += `<rect class="hot" data-act="chest" x="${ch[0] - 40}" y="${ch[1] - 26}" width="80" height="52" fill="#fff" opacity="0"/>`;
    if (g.tool === 'pins') pinAt().forEach((p, i) => { if (!g.pins[i]) s += `<circle class="hot" data-act="pin:${i}" cx="${p[0]}" cy="${p[1]}" r="18" fill="#fff" opacity="0"/>`; });
    if (!g.cut) s += `<rect class="hot" data-act="lift" x="482" y="${cy1 - 28}" width="36" height="28" fill="#fff" opacity="0"/>`;
    // once the wall is lifted, show the student WHERE the incision goes: the drag corridor is
    // only a few dozen user units wide and invisible, which leaves the dissection looking stuck
    if (!g.cut && g.lifted) {
      const [k0, k1] = cutRange(), sharp = g.tool === 'scissors';
      s += `<line x1="500" y1="${k0}" x2="500" y2="${k1}" stroke="${sharp ? '#f59e0b' : '#94a3b8'}" stroke-width="2.2" stroke-dasharray="7 5" opacity="${sharp ? 0.95 : 0.55}"/>`
        + `<circle cx="500" cy="${k0}" r="3" fill="${sharp ? '#f59e0b' : '#94a3b8'}"/><circle cx="500" cy="${k1}" r="3" fill="${sharp ? '#f59e0b' : '#94a3b8'}"/>`
        + `<rect class="hot" data-act="midline" x="${CUT_W0}" y="${k0 - 6}" width="${(500 - CUT_W0) * 2}" height="${k1 - k0 + 12}" fill="#fff" opacity="0"/>`
        + tag(500, k1 + 18, sharp ? 'drag the scissors down this line — or click along it' : 'take the scissors and cut along this line', '#b45309');
    }
    if (g.cut && !open) { const w = B ? 40 : P ? 48 : 76, x0 = real ? 500 - 6 - w : 420;
      s += `<rect class="hot" data-act="flap:0" x="${x0}" y="${cy0 + 14}" width="${w}" height="${cy1 - cy0 - 30}" fill="#fff" opacity="0"/><rect class="hot" data-act="flap:1" x="506" y="${cy0 + 14}" width="${w}" height="${cy1 - cy0 - 30}" fill="#fff" opacity="0"/>`; }
    // on the board the skin comes off first: the muscle wall is still shut and has to be opened
    if (B && open && !g.musc) {
      const [cx, cyy, cw, chh] = B.cav;
      s += `<rect class="hot" data-act="musc" x="${cx}" y="${cyy}" width="${cw}" height="${chh}" fill="#fff" opacity="0"/>`
        + tag(500, cyy + chh + 18, 'abdominal wall still closed: open it with the scissors', '#7c2d12');
    }
    if (open && !(B && !g.musc)) {
      const T = cavTf();
      const wrap = inner => T ? `<g transform="translate(${f2(T.tx)} ${f2(T.ty)}) scale(${f2(T.k)})">${inner}</g>` : `<g ${abd}>${inner}</g>`;
      if (phO() && !B) { s += DB.cfg.visceraOver ? DB.cfg.visceraOver(g) : ''; s += (g.excised && !g.held && !g.inDish ? excisedArt() : ''); }
      s += wrap(DB.cfg.visceraHot ? DB.cfg.visceraHot(g) : '');
    }
    return s;
  }
  function abdomen() {
    const g = G(); let s = '';
    s += flapT('M456 240 C412 262 384 320 386 380 C388 430 412 458 452 468 L426 474 C378 456 352 402 356 330 C360 268 394 236 440 230 Z', 'fa0');
    s += flapT('M544 240 C588 262 616 320 614 380 C612 430 588 458 548 468 L574 474 C622 456 648 402 644 330 C640 268 606 236 560 230 Z', 'fa1');
    [[372, 300], [628, 300], [380, 430], [620, 430]].forEach(([x, y]) => s += pin(x, y, '#e5e7eb'));
    s += `<clipPath id="cavClip"><path d="${CAV}"/></clipPath><path d="${CAV}" fill="url(#cavityG)" stroke="#2a0607" stroke-width="2"/>`;
    s += `<g clip-path="url(#cavClip)">${DB.cfg.viscera ? DB.cfg.viscera(g) : ''}</g>`;
    if (DB.cfg.visceraOver) s += DB.cfg.visceraOver(g);
    s += excisedArt();
    return s;
  }
  // the excised tissue lying on the wax beside the animal, or held in the forceps
  function excisedArt() {
    const g = G(); let s = '';
    const DP = C('dishPhoto', null);
    if (g.excised && !g.held && !g.inDish && !C('cannula', false) && organPic()) {
      const w = 160, h = w / organPic().ar, x = 740, y = 424;
      s += `<ellipse cx="${x}" cy="${f2(y + h * .42)}" rx="${w * .46}" ry="${f2(h * .22)}" fill="#000" opacity=".4" filter="url(#blur3)"/>` + DB.organImg(x, y, w, 0)
        + `<rect class="hot" data-act="segment" x="${x - w / 2}" y="${f2(y - h / 2)}" width="${w}" height="${f2(h)}" fill="#fff" opacity="0"/>`
        + tag(x, y - h / 2 - 10, `${ORG()} taken: forceps to lift it`, '#7c2d12');
    } else if (g.excised && !g.held && !g.inDish && !C('cannula', false) && DP && DP.organOnly) {
      // the module's own photograph of the organ, lying on the bench beside the tray
      const w = 196, h = w * DP.h / DP.w, x = 650, y = 424 - h / 2;
      s += `<ellipse cx="${x + w / 2}" cy="${y + h * .78}" rx="${w * .46}" ry="${h * .22}" fill="#000" opacity=".35" filter="url(#blur3)"/>`
        + `<image x="${x}" y="${f2(y)}" width="${w}" height="${f2(h)}" preserveAspectRatio="none" decoding="sync" href="${IMG_BASE}${DP.name}.webp?v=1"/>`
        + `<rect class="hot" data-act="segment" x="${x}" y="${f2(y)}" width="${w}" height="${f2(h)}" fill="#fff" opacity="0"/>`
        + tag(x + w / 2, y - 10, `${ORG()} taken: forceps to lift it`, '#7c2d12');
    } else if (g.excised && !g.held && !g.inDish && !C('cannula', false)) {
      const d = C('wasteD', 'M660 440 C690 404 742 470 790 432 C806 420 824 424 832 438');
      s += `<path d="${d}" fill="none" stroke="#f2e2ae" stroke-width="22" opacity=".45" transform="translate(0 12)"/>`
        + tube(d, C('tissueW', 13), C('tissueBody', '#efc3b4'), C('tissueEdge', '#9d5f52'))
        + `<path class="hot" data-act="segment" d="${d}" fill="none" stroke="#fff" stroke-width="34" opacity="0"/>`;
    }
    if (g.held) s += tag(840, 446, `${ORG()} held in the forceps`, '#7c2d12');
    return s;
  }

  // ---------------------------------------------------------------- the dish close-up
  const SEGD = () => C('dishD', [[[230, 300], [270, 170], [400, 160], [450, 250]], [[450, 250], [500, 340], [620, 380], [700, 270]]]);
  const SEGD_CUT = () => C('dishDCut', [[[230, 300], [270, 170], [400, 160], [450, 250]], [[450, 250], [478, 300], [530, 334], [574, 346]]]);
  const PIECE = () => C('pieceAt', [400, 430, 530]);
  function dishView() {
    const g = G(); let s = '';
    const flush = C('flush', false), W = C('dishW', 30), body = C('tissueBody', '#efc3b4'), edge = C('tissueEdge', '#9d5f52');
    // a module may give a photograph of its own organ lying in the dish, in place of the drawn one
    const DP = C('dishPhoto', null);
    // a photograph of the organ alone (organOnly) is laid INTO the drawn dish; a photograph of the
    // whole dish replaces it. Either may give a second plate for once the mesentery is trimmed off.
    const dpName = () => (G().mes && DP.trimmed) ? DP.trimmed : DP.name;
    const dpImg = () => `<image x="${DP.x}" y="${DP.y}" width="${DP.w}" height="${DP.h}" preserveAspectRatio="none" decoding="sync" href="${IMG_BASE}${dpName()}.webp?v=1"/>`;
    s += `<ellipse cx="470" cy="290" rx="306" ry="220" fill="#000" opacity=".35" filter="url(#blur3)"/>`;
    if (DP && !DP.organOnly) s += dpImg()
      + `<ellipse cx="466" cy="286" rx="288" ry="204" fill="${ready() ? '#bae6fd' : '#1f2937'}" opacity="${ready() ? .14 : .3}"/>`;
    else {
      s += `<ellipse cx="466" cy="282" rx="300" ry="214" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="4"/>`;
      s += `<ellipse cx="466" cy="286" rx="288" ry="204" fill="${ready() ? '#bae6fd' : '#1f2937'}" opacity="${ready() ? .32 : .2}"/><ellipse cx="466" cy="276" rx="294" ry="208" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`;
      s += `<path d="M230 140 Q330 86 470 84" fill="none" stroke="#fff" stroke-width="6" opacity=".3" stroke-linecap="round"/>`;
      if (DP) s += dpImg() + `<ellipse cx="466" cy="286" rx="288" ry="204" fill="#bae6fd" opacity=".1"/>`;
    }
    s += `<path d="M700 60 L700 150 Q700 160 690 164" fill="none" stroke="#e2e8f0" stroke-width="4" opacity=".8"/>${[0, 1, 2, 3].map(i => `<circle cx="${688 - i * 3}" cy="${168 + i * 8}" r="${2 + i * .4}" fill="#fff" opacity=".7"/>`).join('')}`;
    s += `<line x1="250" y1="452" x2="302" y2="452" stroke="#f8fafc" stroke-width="2.5"/><line x1="250" y1="446" x2="250" y2="458" stroke="#f8fafc" stroke-width="1.5"/><line x1="302" y1="446" x2="302" y2="458" stroke="#f8fafc" stroke-width="1.5"/>${lbl(276, 472, '1 cm', { s: 9, c: '#f8fafc' })}`;
    const segs = g.piece ? SEGD_CUT() : SEGD(), d = segD(segs);
    // fat / mesentery along one border (drawn only when the organ itself is drawn)
    if (!g.mes && !DP) {
      s += `<path d="${d}" fill="none" stroke="#f2e2ae" stroke-width="64" opacity=".42" stroke-linecap="round" transform="translate(0 30)"/>`;
      along(segs, 18).forEach(p => s += `<path d="M${p.x} ${p.y + 12} q${-p.ty * 8 + 4} 18 ${-p.ty * 6} 40" fill="none" stroke="#b91c1c" stroke-width="1.3" opacity=".65"/>`);
    } else if (!DP) along(segs, 9).forEach(p => s += `<path d="M${p.x} ${p.y + 13} l3 6" stroke="#e8d79c" stroke-width="3" opacity=".7"/>`);
    if (!DP) {
      s += tube(d, W, body, edge);
      s += `<path d="${d}" fill="none" stroke="#d99a88" stroke-width="1" stroke-dasharray="1 5" opacity=".8"/>`;
    } else if (g.piece) s += `<path d="${d}" fill="none" stroke="#7f2a22" stroke-width="2.5" stroke-dasharray="7 5" opacity=".85"/>`;
    if (flush) {
      const cont = g.flushed >= 2 ? 0 : g.flushed === 1 ? .28 : .62;
      // on a photograph of the organ the contents show as a soft shadow through the wall, not as drawn specks
      if (cont && organPic()) s += `<path d="${d}" fill="none" stroke="#5b4a22" stroke-width="30" stroke-linecap="round" opacity="${f2(cont * .6)}" filter="url(#blur3)"/>`;
      else if (cont) along(segs, 13, .05, .95).forEach((p, i) => s += `<ellipse cx="${p.x + (i % 2 ? 3 : -3)}" cy="${p.y}" rx="${7 + (i % 3) * 2}" ry="5" fill="#5b4a22" opacity="${cont}"/>`);
    }
    const e0 = along(segs, 1, 0, 0)[0], e1 = along(segs, 1, 1, 1)[0];
    if (!DP) [e0, e1].forEach(p => s += `<ellipse cx="${p.x}" cy="${p.y}" rx="${W / 2}" ry="6" fill="#7f2a22" stroke="${edge}" transform="rotate(${Math.atan2(p.ty, p.tx) * 57.3 + 90} ${p.x} ${p.y})"/>`);
    if (flush) {
      const ft = S.t - g.flushT;
      if (ft >= 0 && ft < 8) { const a = 1 - ft / 8; for (let i = 0; i < 16; i++) { const r = 10 + ft * 9 + (i % 4) * 6, an = i * 0.8; s += `<circle cx="${e1.x + 8 + Math.cos(an) * r}" cy="${e1.y + Math.sin(an) * r * 0.6}" r="${2 + (i % 3)}" fill="#6b5a2e" opacity="${(g.flushed >= 2 ? .3 : .75) * a}"/>`; } }
    }
    if (g.piece) {
      const [x0, y, x1] = PIECE(), pd = `M${x0} ${y} L${x1} ${y}`;
      const th = organPic() ? (x1 - x0) / organPic().ar / 2 : 15;      // half the thickness of the piece: how far the ties reach
      if (organPic()) s += `<g filter="url(#sh2)">${DB.organImg((x0 + x1) / 2, y, x1 - x0, 0)}</g>`;
      else if (DP && DP.cut) {
        // the piece is a crop of the same photograph: a real length of the organ, turned horizontal
        const [cx, cy, cw, chh, rot] = DP.cut, k = (x1 - x0) / cw;
        // the crop box (cx, cy) in the photograph is brought to the centre of the piece, turned level and scaled
        s += `<clipPath id="dpCut"><rect x="${f2(x0)}" y="${f2(y - chh * k / 2)}" width="${f2(x1 - x0)}" height="${f2(chh * k)}" rx="${f2(chh * k / 2)}"/></clipPath>
          <g clip-path="url(#dpCut)" filter="url(#sh2)"><g transform="translate(${f2((x0 + x1) / 2)} ${f2(y)}) rotate(${-(rot || 0)}) scale(${f2(k)}) translate(${f2(-cx)} ${f2(-cy)})">
          <image x="${DP.x}" y="${DP.y}" width="${DP.w}" height="${DP.h}" preserveAspectRatio="none" decoding="sync" href="${IMG_BASE}${DP.name}.webp?v=1"/></g></g>`;
      } else {
        s += tube(pd, W - 2, body, edge) + `<path d="${pd}" fill="none" stroke="#d99a88" stroke-width="1" stroke-dasharray="1 5"/>`;
        if (g.pieceFlags.includes('unflushed')) [0, 1, 2].forEach(i => s += `<ellipse cx="${x0 + 30 + i * 35}" cy="${y}" rx="8" ry="5" fill="#5b4a22" opacity=".5"/>`);
        if (!g.mes) s += `<path d="M${x0 + 10} ${y + 15} Q${(x0 + x1) / 2} ${y + 44} ${x1 - 10} ${y + 15}" fill="#f2e2ae" opacity=".45"/>`;
        [x0, x1].forEach(x => s += `<ellipse cx="${x}" cy="${y}" rx="5" ry="${W / 2.2}" fill="#7f2a22" stroke="${edge}"/>`);
      }
      if (g.ties[0]) s += `<path d="M${x0 + 8} ${y - th} L${x0 + 8} ${y + th}" stroke="#fafaf9" stroke-width="2.6"/><path d="M${x0 + 8} ${y - th} C${x0 - 20} ${y - 40} ${x0 - 40} ${y - 30} ${x0 - 60} ${y - 50}" fill="none" stroke="#fafaf9" stroke-width="1.4"/>`;
      if (g.ties[1]) s += `<path d="M${x1 - 8} ${y - th} L${x1 - 8} ${y + th}" stroke="#fafaf9" stroke-width="2.6"/><path d="M${x1 - 8} ${y - th} C${x1 + 20} ${y - 40} ${x1 + 40} ${y - 30} ${x1 + 60} ${y - 50}" fill="none" stroke="#fafaf9" stroke-width="1.4"/>`;
      s += `<circle class="hot" data-act="pend:0" cx="${x0}" cy="${y}" r="20" fill="#fff" opacity="0"/><circle class="hot" data-act="pend:1" cx="${x1}" cy="${y}" r="20" fill="#fff" opacity="0"/><rect class="hot" data-act="piece" x="${x0 + 22}" y="${y - 16}" width="${x1 - x0 - 44}" height="32" fill="#fff" opacity="0"/>`;
      s += tag((x0 + x1) / 2, y + 52, `${C('pieceLen', '2.5 cm')} piece for the bath`, '#7c2d12');
    }
    if (!g.mes) s += `<path class="hot" data-act="mesent" d="${d}" fill="none" stroke="#fff" stroke-width="40" opacity="0" transform="translate(0 38)"/>`;
    s += `<path class="hot" data-act="segb" d="${d}" fill="none" stroke="#fff" stroke-width="${C('dishHitW', 34)}" opacity="0"/>`;
    s += `<circle class="hot" data-act="sego" cx="${e0.x}" cy="${e0.y}" r="24" fill="#fff" opacity="0"/>`;
    if (!g.piece && C('endLabels', null)) s += tag(e0.x + 4, e0.y + 44, C('endLabels')[0], '#334155') + tag(e1.x, e1.y + 44, C('endLabels')[1], '#334155');
    return s;
  }

  // ---------------------------------------------------------------- what the student does
  DB.act = function (a, arg) {
    const g = G();
    if (a === 'tool') { g.tool = arg; say(`${TOOLS()[arg].charAt(0).toUpperCase() + TOOLS()[arg].slice(1)} in hand.`); return; }
    if (a === 'view') { g.view = arg; buildScene(); return; }
    const need = t => { if (g.tool !== t) { say(`Pick up the ${TOOLS()[t]} from the instrument tray first.`, true); return false; } return true; };
    const open = g.flaps[0] && g.flaps[1];
    if (a === 'eye') { if (!need('forceps')) return; g.eye = true; say(C('eyeSay', 'Touched the cornea with the forceps tip: <b>no blink</b>. Corneal reflex absent.')); }
    else if (a === 'chest') {
      if (open) { say('Thorax: leave it closed.'); return; }
      g.chest = true; say(C('chestSay', 'Watched and palpated the chest: <b>no respiratory movement, no heartbeat</b>. Death is confirmed.'));
    }
    else if (a === 'pin') {
      if (!(g.eye && g.chest)) { say('Confirm death first: corneal reflex (forceps on the eye) and absence of breathing / heartbeat (chest).', true); return; }
      if (!need('pins')) return; g.pins[arg] = 1;
      say(g.pins.every(Boolean) ? 'All four paws pinned: the animal lies flat on its back.' : 'Paw pinned to the board.');
    }
    else if (a === 'lift') {
      if (!g.pins.every(Boolean)) { say('Pin all four paws first.', true); return; }
      if (!need('forceps')) return; g.lifted = true;
      say('Skin and abdominal wall lifted with the forceps just above the pubis, clear of the gut. Now take the scissors and cut along the midline up to the xiphisternum (drag).');
    }
    else if (a === 'midline') {
      if (!g.pins.every(Boolean)) { say('Pin all four paws first.', true); return; }
      if (!g.lifted) { say('Lift the skin and abdominal wall with the forceps first, or you will cut straight into the gut.', true); return; }
      if (!need('scissors')) return;
      const [k0, k1] = cutRange(), span = k1 - k0, n = g.cutN = (g.cutN || 0) + 1;
      if (!cutAdd(k0 + span * (n - 1) / 3, k0 + span * n / 3 + 2))
        say(`Cut a little further down the line (${n} of 3). You can also hold the mouse down and drag the scissors along it.`);
    }
    else if (a === 'flap') { if (!need('forceps')) return; g.flaps[arg] = 1; say(g.flaps[0] && g.flaps[1] ? (bd() ? 'Both skin flaps reflected and pinned back. The abdominal wall lies bare: open it next.' : C('openSay', 'Both flaps of the abdominal wall reflected and pinned. The viscera are exposed.')) : 'Flap reflected.'); }
    else if (a === 'musc') {
      if (!need('scissors')) return; g.musc = 1; beep('ok');
      say(C('openSay', 'Abdominal wall opened along the linea alba and laid back. The viscera are exposed.'));
    }
    else if (a === 'segment') { if (!need('forceps')) return; g.held = true; say(`${ORG().charAt(0).toUpperCase() + ORG().slice(1)} lifted with the forceps. Put it straight into the dish of ${PSSN()}.`); }
    else if (a === 'dish') {
      if (g.inDish) { g.view = 'dish'; buildScene(); return; }
      if (!g.held) { say(ready() ? `Petri dish of ${PSSN()} at room temperature, aerated.` : `The dish is empty: prepare the ${PSSN()} solution at station 1.`); return; }
      if (!ready()) { say(`The dish has no ${PSSN()}: the tissue would dry and die. Prepare the solution at station 1 first.`, true); return; }
      g.inDish = true; g.held = false; g.view = 'dish'; beep('done');
      say(C('dishSay', `Tissue placed in ${PSSN()}. Now trim it, cut a piece and tie a thread to each end.`));
      buildScene(); return;
    }
    else if (a === 'mesent') {
      if (g.tool === 'forceps') { say(C('mesForceps', 'Holding the tissue by its attachment: the wall is not squeezed.')); return; }
      if (!need('scissors')) return; g.mes = true; beep('ok'); say(C('mesSay', 'Fat and connective tissue trimmed away close to the wall without nicking it.'));
    }
    else if (a === 'sego' || a === 'segb') {
      if (a === 'sego' && g.tool === 'syringe' && C('flush', false)) {
        if (g.piece) { say('Flush the long segment before you cut pieces from it.', true); return; }
        g.flushed = Math.min(2, g.flushed + 1); g.flushT = S.t; beep('low');
        say(g.flushed === 1 ? `${PSSN()} pushed gently through the lumen from the oral end: contents washed out of the aboral end. Flush once more until it runs clear.` : 'Flushed again: the fluid now runs clear. The lumen is clean.');
      } else if (g.tool === 'scissors') {
        if (g.piece) { say('A piece has already been cut.'); return; }
        g.piece = true; g.pieceFlags = [];
        if (C('flush', false) && g.flushed < 2) g.pieceFlags.push('unflushed');
        if (!g.mes) g.pieceFlags.push('mesentery left');
        beep('ok');
        say(`Cut a ${C('pieceLen', '2.5 cm')} piece.${g.pieceFlags.includes('unflushed') ? ' ⚠ The lumen was not flushed clear: contents left inside will disturb the record.' : ''}${!g.mes ? ' ⚠ Fat and connective tissue still attached: the piece will twist in the bath.' : ''} Tie a thread to each end.`, g.pieceFlags.length > 0);
      } else if (g.tool === 'forceps') { g.squeezed++; say(`⚠ You pinched the wall with the forceps. Crushed smooth muscle contracts poorly: handle the ${ORG()} only by its threads.`, true); }
      else if (g.tool === 'syringe') say('Insert the blunt cannula into the <b>oral</b> end and flush gently towards the aboral end.', true);
      else say('Pick an instrument first.');
    }
    else if (a === 'pend') {
      if (g.tool === 'thread') { g.ties[arg] = 1; say(g.ties[0] && g.ties[1] ? 'Threads tied at both ends. The piece is ready for the organ bath.' : `Thread tied at the ${arg ? 'top' : 'bottom'} end${arg ? ' (long tail for the lever)' : ' (for the hook of the tissue holder)'}.`); }
      else if (g.tool === 'forceps') { g.squeezed++; say('⚠ Pinched the cut end with the forceps. Hold the piece by its threads instead.', true); }
      else say('Use the cotton thread to tie each end.');
    }
    else if (a === 'piece') { if (g.tool === 'forceps') { g.squeezed++; say('⚠ You squeezed the piece with the forceps: the muscle is damaged. Hold it by its threads.', true); } else say('Tie both ends with thread, then mount it in the bath.'); }
    else if (DB.cfg.organAct) DB.cfg.organAct(a, arg, g);
  };
  // the old piece goes with the old animal: take it off the holder and the lever, so that the new
  // one can be mounted, and start its condition and its equilibration afresh. The apparatus
  // settings (load, level, writing point) and the records already made are kept.
  function clearMount() {
    const m = S.mount, T = S.tis;
    if (!m || !T) return false;
    const was = m.held || m.hook;
    const close = (window.IB && IB.cfg && IB.closeResponse) || window.closeResponse;
    if (S.open && close) close();
    Object.assign(m, { held: false, hook: false, lowered: false, lever: false, at: null });
    const NEW = { h: 0, hp: 0, S: 0, Sd: 0, Rd: 0, fPk: 0, occPk: 0, expo: 0, atrEq: 0, hypox: 0, viab: 1, drift: 1, gain: 1, sens: 0.9 + Math.random() * 0.2 };
    Object.keys(NEW).forEach(k => { if (k in T) T[k] = NEW[k]; });
    if (S.equil) S.equil = { washes: [], done: false };
    return was;
  }
  DB.newAnimal = function () {
    const n = G().n + 1, was = clearMount();
    // cfg.gpExtra: fields a module keeps on the tissue besides the ones DB.fresh() gives it
    S.gp = Object.assign(DB.fresh().gp, C('gpExtra', () => ({}))(), { n });
    say(`${was ? `The old ${ORG()} has been taken off the holder and discarded. ` : ''}${C('animal', {}).name || 'Animal'} no. ${n} from the animal house (Reduction: one animal normally gives tissue for several assays).`);
    buildScene(); renderCtx(); refreshChecklist();
  };
  // the midline incision is made by dragging the scissors
  let _drag = null;
  DB.down = function (e) {
    if (S.station !== DB.cfg.station || G().view !== 'animal') return;
    const g = G(); if (g.cut || g.tool !== 'scissors') return;
    const p = svgPoint($('scene'), e);
    const [c0, c1] = cutRange();
    if (Math.abs(p.x - 500) > CUT_TOL_D || p.y < c0 - 8 || p.y > c1 + 8) return;
    if (!g.lifted) { say('Lift the skin and abdominal wall with the forceps first, or you will cut straight into the gut.', true); return; }
    _drag = { y: p.y }; e.preventDefault();
  };
  // record a stretch of the incision; returns true once enough of the line has been cut
  function cutAdd(y0, y1) {
    const g = G(), [c0, c1] = cutRange();
    g.cutPath.push([Math.max(c0, Math.min(y0, y1)), Math.min(c1, Math.max(y0, y1))]);
    const segs = g.cutPath.slice().sort((u, v) => u[0] - v[0]); let cov = 0, cur = null;
    segs.forEach(([u, v]) => { if (!cur) cur = [u, v]; else if (u <= cur[1]) cur[1] = Math.max(cur[1], v); else { cov += cur[1] - cur[0]; cur = [u, v]; } });
    if (cur) cov += cur[1] - cur[0];
    if (cov <= (c1 - c0) * 0.82) return false;
    g.cut = 1; _drag = null; beep('ok');
    say('Midline incision through skin and linea alba from pubis to xiphisternum. Reflect each flap with the forceps.');
    refreshChecklist(); return true;
  }
  DB.move = function (e) {
    if (!_drag) return;
    const p = svgPoint($('scene'), e), g = G();
    if (Math.abs(p.x - 500) > CUT_TOL_M) { say('Keep the cut in the midline (linea alba).', true); _drag = null; return; }
    const y = _drag.y; _drag.y = p.y;
    cutAdd(y, p.y);
    DB.dyn();
  };
  DB.up = () => { _drag = null; };

  DB.ctx = function () {
    const g = G();
    return `<b>In hand:</b> ${g.tool ? TOOLS()[g.tool] : 'nothing (pick an instrument)'}
      <p style="color:#64748b;margin-top:6px">${g.view === 'dish' ? C('dishHint', 'Close-up of the dish. Trim the fat, cut the piece, tie both ends.') : g.tool === 'scissors' && g.lifted && !g.cut ? 'Press and <b>drag</b> along the midline from the pubis up to the xiphisternum.' : 'Click the animal where the instrument should act.'}</p>
      <p style="margin-top:6px">Animals used: <b>${g.n}</b>${g.seg ? ` • taken: <b>${g.seg}</b>` : ''}${g.squeezed ? ` • <span style="color:#b91c1c">tissue pinched ×${g.squeezed}</span>` : ''}</p>
      <div class="row">${g.inDish ? `<button class="xb-btn sec" onclick="dbAct('view','${g.view === 'dish' ? 'animal' : 'dish'}')">${g.view === 'dish' ? 'Back to the animal' : 'Dish close-up'}</button>` : ''}${g.excised || g.squeezed > 1 ? `<button class="xb-btn warn" onclick="if(confirm('Discard this tissue and take a new animal?')) dbNewAnimal()">Take a new animal</button>` : ''}</div>`;
  };

  // a module that cannulates its organ in place (the frog heart) takes DB.steps(4) and adds its own
  // Every hand movement of the dissection is its own line, so nothing a student has to do is
  // left implicit. n picks where the list stops: a step key (preferred) or a count (older pages).
  DB.steps = function (n) {
    const st = DB.cfg.station, flush = C('flush', false);
    const out = [
      { k: 'death', g: 'Dissection', st, t: C('deathT', 'Confirm death'), done: () => G().eye && G().chest, how: C('deathHow', 'Forceps on the cornea (no blink), then watch and palpate the chest (no breathing, no heartbeat).'), tg: () => [G().eye ? 'chest' : 'eye'] },
      { k: 'pin', g: 'Dissection', st, t: 'Pin all four paws', done: () => G().pins.every(Boolean), how: 'Dissecting pins through each paw into the wax board, the animal on its back.', tg: () => { const i = G().pins.findIndex(p => !p); return i < 0 ? [] : ['pin:' + i]; } },
      { k: 'lift', g: 'Dissection', st, t: C('liftT', 'Lift the wall clear of the gut'), done: () => G().lifted, how: C('liftHow', 'Blunt forceps: pick up the skin and wall just above the pubis and hold them up, so the first cut cannot reach the intestine underneath.'), tg: () => ['lift'] },
      { k: 'cut', g: 'Dissection', st, t: 'Cut up the midline', done: () => !!G().cut, how: 'Scissors along the dashed line down the middle of the belly, from the pubis up to the breastbone. Hold the mouse down and drag along it, or click your way up it.', tg: () => ['midline'] },
      { k: 'flaps', g: 'Dissection', st, t: bd() ? 'Reflect both flaps and pin them back' : 'Reflect both flaps', done: () => G().flaps[0] && G().flaps[1], how: 'Forceps: turn each side of the incision outwards and pin it down, so the opening stays open.', tg: () => [G().flaps[0] ? 'flap:1' : 'flap:0'] },
      ...(bd() ? [{ k: 'openwall', g: 'Dissection', st, t: C('openT', 'Open the abdominal wall'), done: () => G().musc, how: C('openHow', 'Scissors through the muscle wall along the same midline, keeping the blade tip up so the gut is not nicked.'), tg: () => ['musc'] }] : []),
      { k: 'find', g: 'Dissection', st, t: () => `Find and remove the ${ORG()}`, done: () => G().excised, how: C('findHow', 'Identify the organ, then cut it free with the scissors.'), tg: C('findTg', () => []) },
      { k: 'dish', g: 'Dissection', st, t: () => `Into the dish of ${PSSN()}`, done: () => G().inDish, how: () => `Lift it with the forceps and put it straight into the dish; it must never dry.`, tg: () => [G().held ? 'dish' : 'segment'] },
      { k: 'trim', g: 'Dissection', st, t: 'Trim the fat and connective tissue', done: () => G().mes, how: C('mesHow', 'Scissors: trim close to the wall without nicking it.'), tg: () => ['mesent'] }
    ];
    if (flush) out.push({ k: 'flush', g: 'Dissection', st, t: 'Flush the lumen clear', done: () => G().flushed >= 2, how: () => `Blunt cannula into the oral end; push ${PSSN()} through until it runs clear (twice).`, tg: () => ['sego'] });
    if (typeof n === 'string') { const i = out.findIndex(x => x.k === n); return i < 0 ? out : out.slice(0, i + 1); }
    if (n) return out.slice(0, n);
    out.push({ k: 'piece', g: 'Dissection', st, t: () => `Cut a ${C('pieceLen', '2.5 cm')} piece and tie both ends`, done: () => G().piece && G().ties[0] && G().ties[1], how: () => `Scissors for the piece, then cotton thread at each end: one for the hook, one for the lever.`, tg: () => G().piece ? ['pend:0', 'pend:1'] : ['segb'] });
    return out;
  };

  window.dbAct = (a, arg) => { DB.act(a, arg); DB.dyn(); renderCtx(); refreshChecklist(); };
  window.dbNewAnimal = () => DB.newAnimal();
})();
