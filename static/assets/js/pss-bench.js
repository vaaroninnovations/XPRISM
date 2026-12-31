// The solutions bench of an organ-bath practical: AR reagent bottles on the shelf, a distilled
// water carboy, an analytical balance with weighing boats, a 2 L volumetric flask, a glass rod,
// the drug stock vial and the dilution tubes. The student weighs every salt, adds them in the
// right order, makes up to the mark, labels the flask and then makes the dilutions by pipette.
// Taken from the module 14/15 bench so every organ-bath practical prepares its solution the same way.
// A module sets PB.cfg, merges PB.fresh() into its state S, and calls PB.scene(), PB.act(),
// PB.dyn(), PB.ctx(), PB.steps(), PB.onStation().
// Needs lab-core.js, lab-bench.js and invivo-bench.js (say, lbl, tag, room, refreshChecklist).
(function () {
  const PB = window.PB = { cfg: null };
  const C = (k, d) => { const v = PB.cfg ? PB.cfg[k] : undefined; return v === undefined ? d : v; };
  const RX = () => PB.cfg.rx;
  const ORDER = () => PB.cfg.order;
  const LITRES = () => C('litres', 2);
  const VOL = () => LITRES() * 1000;                       // the mark on the flask, mL
  const PSS = () => C('pss', 'Tyrode');
  const TUBES = () => PB.cfg.tubes;
  const TKEYS = () => Object.keys(PB.cfg.tubes);
  // a bench may carry more than one drug stock: cfg.stocks is the list, cfg.stock the single one.
  // Source keys are 'stock' for the first and 'stock1', 'stock2'... for the rest.
  const STOCKS = () => Array.isArray(PB.cfg.stocks) ? PB.cfg.stocks : [PB.cfg.stock];
  const SI = k => k === 'stock' ? 0 : +k.slice(5);
  const STOCK = i => STOCKS()[i || 0];
  PB.stocks = STOCKS;
  const UNITS = () => STOCK().units || 'µg/mL';
  const TUBE_MAX = () => C('tubeMax', 15);
  const redraw = () => { if (PB.cfg.redraw) PB.cfg.redraw(); };

  PB.fresh = () => ({
    flask: { water: 0, salts: {}, order: [], cloudy: false, stirred: true, labelled: false, used: 0, batch: 1 },
    boat: null, tared: false, pip: null,
    tubes: Object.fromEntries(Object.keys(PB.cfg.tubes).map(k => [k, { vol: 0, drug: 0, parts: [], mixed: true }]))
  });

  // ---------------------------------------------------------------- the solution the student made
  PB.ready = () => S.flask.labelled && !S.flask.cloudy;
  PB.left = () => S.flask.labelled ? Math.max(0, S.flask.water - S.flask.used) : 0;
  PB.take = q => { S.flask.used += q; };
  const ratio = k => (S.flask.salts[k] || 0) / (RX()[k].g * LITRES());
  const dev = k => ratio(k) - 1;
  PB.ratio = ratio;
  // what the student's own salt solution does to the tissue in the bath
  PB.quality = function () {
    if (!S.flask.labelled) return { resp: 1, viab: 0, tone: 0, spont: 1 };
    const has = k => RX()[k] !== undefined;
    const ca = has('CaCl2') ? ratio('CaCl2') : 1, k = has('KCl') ? ratio('KCl') : 1;
    const mg = has('MgCl2') ? ratio('MgCl2') : 1, glu = has('Glucose') ? ratio('Glucose') : 1;
    const bic = has('NaHCO3') ? ratio('NaHCO3') : 1, na = has('NaCl') ? Math.abs(dev('NaCl')) : 0;
    let resp = clamp(0.25 + 0.75 * Math.min(ca, 1.5), 0.25, 1.1);
    if (k > 2) resp *= 0.7;
    if (bic < 0.5) resp *= 0.8;                            // unbuffered, acid solution
    const viab = (na > 0.15 ? 0.0006 : 0) + (glu < 0.5 ? 0.0003 : 0) + (S.flask.cloudy ? 0.001 : 0) + (bic < 0.5 ? 0.0002 : 0);
    return { resp, viab, tone: k > 2 ? 8 : 0, spont: (mg < 0.5 ? 1.5 : 1) * (ca > 1.4 ? 1.4 : 1) };
  };
  PB.tubeConc = k => { const t = S.tubes[k]; return t.vol > 0 ? t.drug / t.vol : 0; };
  PB.tubeVol = k => S.tubes[k].vol;
  PB.tubeMixed = k => S.tubes[k].mixed;
  PB.tubeOK = k => { const t = S.tubes[k]; return t.vol >= 5 && t.mixed && Math.abs(PB.tubeConc(k) / TUBES()[k].conc - 1) < 0.03; };
  PB.tubeTake = (k, v) => { const t = S.tubes[k]; t.drug -= PB.tubeConc(k) * v; t.vol = Math.max(0, t.vol - v); };

  // ---------------------------------------------------------------- the bench
  function reagentBottle(k, x, y) {
    const r = RX()[k];
    return `<g class="hot" data-act="salt:${k}" filter="url(#sh)">
      <rect x="${x + 14}" y="${y - 18}" width="34" height="14" rx="2" fill="${r.cap}"/>
      <rect x="${x + 14}" y="${y - 18}" width="34" height="4" rx="1" fill="#fff" opacity=".25"/>
      <rect x="${x + 18}" y="${y - 6}" width="26" height="10" fill="#e5e7eb"/>
      <path d="M${x} ${y + 14} Q${x} ${y + 4} ${x + 16} ${y + 2} L${x + 46} ${y + 2} Q${x + 62} ${y + 4} ${x + 62} ${y + 14} L${x + 62} ${y + 96} Q${x + 62} ${y + 104} ${x + 54} ${y + 104} L${x + 8} ${y + 104} Q${x} ${y + 104} ${x} ${y + 96} Z" fill="url(#hdpe)" stroke="#94a3b8"/>
      <rect x="${x + 3}" y="${y + 60}" width="56" height="40" rx="3" fill="#ffffff" opacity=".85"/>
      <rect x="${x + 6}" y="${y + 30}" width="50" height="48" fill="#fff" stroke="#cbd5e1"/>
      <rect x="${x + 6}" y="${y + 30}" width="50" height="9" fill="${r.cap}"/>
      <text x="${x + 31}" y="${y + 37}" font-size="6" fill="#fff" text-anchor="middle" font-weight="700">AR GRADE</text>
      <text x="${x + 31}" y="${y + 53}" font-size="10.5" fill="#0f172a" text-anchor="middle" font-weight="800">${r.f}</text>
      <text x="${x + 31}" y="${y + 63}" font-size="5.6" fill="#334155" text-anchor="middle">${r.name.length > 20 ? r.name.slice(0, 20) + '…' : r.name}</text>
      <text x="${x + 31}" y="${y + 72}" font-size="5.5" fill="#64748b" text-anchor="middle">500 g • Lot 25-${k.length}41</text>
      <rect x="${x + 6}" y="${y + 6}" width="6" height="94" fill="#fff" opacity=".35" rx="3"/>
    </g>`;
  }
  const flaskLevelY = v => v <= VOL() * 0.85 ? 432 - (v / (VOL() * 0.85)) * 132 : 300 - (v - VOL() * 0.85) / (VOL() * 0.15) * 110;
  PB.flaskLevelY = flaskLevelY;
  function testTube(k, cx, top) {
    const d = TUBES()[k];
    return `<g class="hot" data-act="tube:${k}">
      <clipPath id="tc${k}"><path d="M${cx - 9} ${top} L${cx - 9} ${top + 110} Q${cx - 9} ${top + 122} ${cx} ${top + 122} Q${cx + 9} ${top + 122} ${cx + 9} ${top + 110} L${cx + 9} ${top} Z"/></clipPath>
      <g clip-path="url(#tc${k})"><rect id="tl${k}" x="${cx - 10}" y="${top + 122}" width="20" height="0" fill="#dbeafe" opacity=".85"/></g>
      <path d="M${cx - 9} ${top} L${cx - 9} ${top + 110} Q${cx - 9} ${top + 122} ${cx} ${top + 122} Q${cx + 9} ${top + 122} ${cx + 9} ${top + 110} L${cx + 9} ${top}" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="1.8"/>
      <ellipse cx="${cx}" cy="${top}" rx="10" ry="2.5" fill="none" stroke="#94a3b8"/>
      <rect x="${cx - 8}" y="${top + 16}" width="16" height="28" fill="#fefce8" stroke="#ca8a04" stroke-width=".6"/>
      <text x="${cx}" y="${top + 26}" font-size="6.6" text-anchor="middle" font-weight="800" fill="#0f172a">${d.top}</text>
      <text x="${cx}" y="${top + 34}" font-size="4.6" text-anchor="middle" fill="#334155">${UNITS()}</text>
      <text x="${cx}" y="${top + 41}" font-size="4.6" text-anchor="middle" fill="#334155">${d.tag || k}</text>
      ${[2, 4, 6, 8, 10, 12].map(v => `<line x1="${cx - 9}" x2="${cx - 5}" y1="${top + 122 - v * 7.4}" y2="${top + 122 - v * 7.4}" stroke="#475569" stroke-width=".6"/>`).join('')}
    </g>`;
  }
  PB.scene = function () {
    // data-side-dock: bench-fit.js puts the controls in the empty wall beside this drawing
    let s = '<g data-side-dock=""></g>' + room(430);
    s += `<rect x="10" y="168" width="594" height="12" fill="url(#steelH)" filter="url(#sh2)"/><rect x="18" y="180" width="6" height="30" fill="#6b7280"/><rect x="590" y="180" width="6" height="30" fill="#6b7280"/>`;
    const n = ORDER().length, gap = n > 7 ? Math.floor(574 / n) : 82;
    ORDER().forEach((k, i) => s += reagentBottle(k, 20 + i * gap, 62));
    s += `<g class="hot" data-act="water" filter="url(#sh)">
      <path d="M40 300 Q40 270 70 266 L150 266 Q180 270 180 300 L180 420 Q180 432 168 432 L52 432 Q40 432 40 420 Z" fill="url(#hdpe)" stroke="#94a3b8"/>
      <path d="M44 318 L176 318 L176 420 Q176 428 166 428 L54 428 Q44 428 44 420 Z" fill="url(#liquid)" opacity=".8"/>
      <rect x="92" y="250" width="36" height="18" rx="3" fill="#2563eb"/>
      <rect x="58" y="338" width="104" height="44" rx="3" fill="#fff" opacity=".92"/>
      ${lbl(110, 356, 'DISTILLED WATER', { s: 10, w: 800, c: '#1d4ed8' })}${lbl(110, 371, '20 L • freshly glass-distilled', { s: 7, c: '#475569', w: 500 })}
      <rect x="172" y="404" width="26" height="9" fill="url(#steelH)"/><rect x="192" y="396" width="7" height="22" rx="2" fill="#1e40af"/>
      <rect x="48" y="276" width="8" height="140" rx="4" fill="#fff" opacity=".35"/>
    </g>${lbl(110, 452, 'Distilled water carboy', { c: '#cbd5e1' })}`;
    s += `<g class="hot" data-act="balance" filter="url(#sh)">
      <rect x="236" y="342" width="190" height="92" rx="10" fill="url(#plasticW)" stroke="#94a3b8"/>
      <rect x="246" y="394" width="170" height="32" rx="5" fill="#1f2937"/>
      <rect x="256" y="400" width="96" height="20" rx="3" fill="url(#lcd)"/>
      <text id="balDisp" x="347" y="416" font-size="15" text-anchor="end" fill="#1f2d14" font-family="DSEG7, JetBrains Mono, monospace">0.000</text>
      <text x="352" y="416" font-size="8" fill="#1f2d14" font-weight="700">g</text>
      <circle cx="372" cy="410" r="7" fill="#dc2626"/><text x="372" y="413" font-size="6" fill="#fff" text-anchor="middle" font-weight="700">TARE</text>
      <circle cx="396" cy="410" r="7" fill="#475569"/><text x="396" y="413" font-size="6" fill="#fff" text-anchor="middle" font-weight="700">ON</text>
      <rect x="262" y="330" width="138" height="14" rx="3" fill="url(#steelH)"/>
      <ellipse cx="331" cy="330" rx="62" ry="5" fill="#d1d5db" stroke="#9ca3af"/>
      <g id="boatG"></g>
      ${lbl(331, 384, 'Analytical balance  max 220 g  d = 0.001 g', { s: 7.5, c: '#475569', w: 600 })}
    </g>${lbl(331, 452, 'Balance', { c: '#cbd5e1' })}`;
    s += `<g filter="url(#sh2)"><rect x="440" y="412" width="70" height="4" rx="2" fill="url(#steelH)" transform="rotate(-8 475 414)"/><path d="M450 426 l22 0 l-3 7 l-16 0z" fill="#e2e8f0" stroke="#94a3b8"/><path d="M478 428 l22 0 l-3 7 l-16 0z" fill="#e2e8f0" stroke="#94a3b8"/></g>`;
    s += `<g class="hot" data-act="flask">
      <ellipse cx="690" cy="430" rx="92" ry="9" fill="#000" opacity=".35" filter="url(#blur3)"/>
      <clipPath id="flClip"><path d="M676 130 L704 130 L704 300 Q790 318 790 380 Q790 432 690 432 Q590 432 590 380 Q590 318 676 300 Z"/></clipPath>
      <g clip-path="url(#flClip)"><rect id="flLiq" x="580" y="432" width="220" height="0" fill="url(#liquid)"/><rect id="flCloud" x="580" y="432" width="220" height="0" fill="#f1f5f9" opacity="0"/></g>
      <path d="M676 130 L704 130 L704 300 Q790 318 790 380 Q790 432 690 432 Q590 432 590 380 Q590 318 676 300 Z" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="2.4"/>
      <rect x="672" y="118" width="36" height="14" rx="3" fill="#e2e8f0" stroke="#94a3b8"/>
      <line x1="672" x2="708" y1="190" y2="190" stroke="#fde68a" stroke-width="1.6"/>${STOCKS().length > 1 ? `<text x="668" y="193" font-size="8" fill="#fde68a" font-weight="700" text-anchor="end">${VOL()} mL mark</text>` : `<text x="712" y="193" font-size="8" fill="#fde68a" font-weight="700">${VOL()} mL mark</text>`}
      ${lbl(690, 404, VOL() + ' mL', { s: 11, w: 800, c: '#0f172a' })}${lbl(690, 416, 'Class A • 20 °C', { s: 7, c: '#1e293b', w: 600 })}
      <path d="M600 350 Q608 322 650 312" fill="none" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/>
      <rect x="680" y="140" width="5" height="150" fill="#fff" opacity=".45"/>
      <g id="flLabel"></g>
    </g>${lbl(690, 452, 'Volumetric flask', { c: '#cbd5e1' })}`;
    s += `<g class="hot" data-act="rod"><rect x="800" y="298" width="7" height="130" rx="3.5" fill="url(#glass)" stroke="#94a3b8" transform="rotate(14 803 363)"/></g>${lbl(804, 466, 'Glass rod', { c: '#cbd5e1', s: 9 })}`;
    const sts = STOCKS();
    const vial = (st, i, x, y) => `<g class="hot" data-act="${i ? 'stock:' + i : 'stock'}" filter="url(#sh)">
      <rect x="${x + 4}" y="${y}" width="30" height="10" rx="2" fill="#9ca3af"/>
      <rect x="${x}" y="${y + 8}" width="38" height="68" rx="6" fill="url(#amber)" stroke="#3b1d06"/>
      <rect x="${x + 3}" y="${y + 22}" width="32" height="42" fill="#fff"/>
      ${lbl(x + 19, y + 32, st.name, { s: 5.6, w: 800 })}${lbl(x + 19, y + 40, st.sub || '', { s: 4.6, c: '#475569', w: 500 })}${lbl(x + 19, y + 50, st.strength, { s: 7, w: 800, c: '#b91c1c' })}${lbl(x + 19, y + 59, st.note || '', { s: 4.8, c: '#475569', w: 500 })}
    </g>${lbl(x + 19, y + 100, st.shelf || (st.name.charAt(0) + st.name.slice(1).toLowerCase() + ' stock'), { c: '#cbd5e1', s: 9 })}`;
    if (sts.length === 1) s += vial(sts[0], 0, 842, 352);
    else {
      // a second shelf, clear of the flask neck (its mark label moves to the left of the neck), with one amber vial for each drug
      s += `<rect x="722" y="180" width="278" height="11" fill="url(#steelH)" filter="url(#sh2)"/><rect x="730" y="191" width="6" height="24" fill="#6b7280"/><rect x="986" y="191" width="6" height="24" fill="#6b7280"/>`;
      sts.forEach((st, i) => s += vial(st, i, 732 + i * 88, 96));
    }
    const ks = TKEYS();
    // the rack grows to the left as tubes are added, so it never runs off the bench
    const rx = 896 - Math.max(0, ks.length - 2) * 46, rw = 96 + Math.max(0, ks.length - 2) * 46;
    s += `<g filter="url(#sh)"><rect x="${rx}" y="384" width="${rw}" height="10" fill="#e5e7eb" stroke="#9ca3af"/><rect x="${rx}" y="420" width="${rw}" height="10" fill="#e5e7eb" stroke="#9ca3af"/><rect x="${rx + 2}" y="394" width="4" height="26" fill="#9ca3af"/><rect x="${rx + rw - 6}" y="394" width="4" height="26" fill="#9ca3af"/></g>`;
    s += ks.map((k, i) => testTube(k, rx + 24 + i * 46, 300)).join('');
    s += lbl(rx + 24 + (ks.length - 1) * 23, 452, 'Test tubes', { c: '#cbd5e1' });
    s += `<g id="pipG"></g><g id="selHalo"></g>`;
    return s;
  };

  // ---------------------------------------------------------------- what the student does
  PB.act = function (a, arg) {
    const F = S.flask;
    if (a === 'water') { S.sel = { kind: 'water' }; say('Distilled water selected. Enter the volume to pour into the volumetric flask.'); }
    else if (a === 'salt') {
      if (F.labelled) { say(`The ${PSS()} is already made up and labelled. Discard it first if you want to remake it.`, true); return; }
      if (S.boat && S.boat.g > 0) { say(`Transfer the ${RX()[S.boat.key].f} on the balance to the flask before weighing another salt.`, true); return; }
      S.sel = { kind: 'salt', key: arg }; S.boat = null; S.tared = false;
      say(`${RX()[arg].name} selected. Place a weighing boat on the balance and press TARE.`);
    }
    else if (a === 'balance') {
      if (S.sel && S.sel.kind === 'salt' && !S.tared) tare();
      else if (S.boat && S.boat.g > 0) say('Click the volumetric flask to transfer the weighed salt.');
      else say('Choose a reagent bottle from the shelf first.');
    }
    else if (a === 'flask') {
      if (S.boat && S.boat.g > 0) transferSalt();
      else if (S.sel && S.sel.kind === 'water') PB.pourWater();
      else if (S.pip) say('Dispense the pipette into a test tube, not the volumetric flask.', true);
      else S.sel = { kind: 'flask' };
    }
    else if (a === 'rod') {
      if (F.water <= 0) { say('The flask is empty.', true); return; }
      if (F.labelled) { S.sel = { kind: 'flask' }; say('Already mixed and labelled.'); }
      else { F.stirred = true; beep('ok'); say('Swirled and stirred with the glass rod until every crystal dissolved.'); }
    }
    else if (a === 'stock') PB.pipSource(arg ? 'stock:' + arg : 'stock');
    else if (a === 'tube') { if (S.pip) dispense(arg); else S.sel = { kind: 'tube', key: arg }; }
  };
  function tare() { S.boat = { key: S.sel.key, g: 0 }; S.tared = true; beep('tick'); say('Boat placed and balance tared to 0.000 g. Enter the mass to weigh out.'); }
  PB.weighOut = function () {
    if (!S.tared) { say('Place a weighing boat and TARE the balance first.', true); return; }
    const v = parseFloat($('inMass').value);
    if (!(v > 0) || v > 200) { say('Enter a mass in grams (e.g. 1.25).', true); return; }
    const g = Math.max(0, +(v + (Math.random() - 0.5) * 0.002).toFixed(3));
    S.boat.g = g; beep('click');
    say(`Balance reads ${g.toFixed(3)} g of ${RX()[S.boat.key].f}. Click the flask to transfer it (rinse the boat in with water).`);
    redraw();
  };
  function transferSalt() {
    const F = S.flask, k = S.boat.key, g = S.boat.g, last = C('lastSalt', 'CaCl2');
    F.salts[k] = +((F.salts[k] || 0) + g).toFixed(3); F.order.push(k); F.stirred = false;
    const others = ORDER().filter(x => x !== last);
    const risky = ORDER().filter(x => x === 'NaHCO3' || x === 'NaH2PO4' || x === 'KH2PO4');
    if (k === last) {
      const missing = others.filter(x => !(F.salts[x] > 0));
      if (F.water < VOL() * 0.75 && risky.some(x => F.salts[x] > 0)) { F.cloudy = true; say(`⚠ The solution turned milky: calcium carbonate/phosphate precipitated because ${RX()[last].f} met concentrated bicarbonate and phosphate. This ${PSS()} is unusable.`, true); }
      else if (missing.length) say(`${RX()[last].f} added. It should go in last: ${missing.map(x => RX()[x].f).join(', ')} still to add.`, true);
      else say(`${RX()[last].f} added last to the diluted solution: no precipitate. Stir, then make up to the mark.`);
    } else if (F.salts[last] > 0 && risky.includes(k)) {
      F.cloudy = true; say(`⚠ Adding ${RX()[k].f} after the ${RX()[last].f} produced a white precipitate. This ${PSS()} is unusable.`, true);
    } else say(`${g.toFixed(3)} g ${RX()[k].f} transferred to the flask.${F.water < 50 ? ' Add water to dissolve it.' : ' Stir to dissolve.'}`);
    S.boat = null; S.tared = false; S.sel = null; beep('ok');
  }
  PB.pourWater = function () {
    const F = S.flask, v = parseFloat(($('inWater') || {}).value);
    if (F.labelled) { say(`The ${PSS()} is already labelled.`, true); return; }
    if (!(v > 0)) { say('Enter the volume of water to add (mL).', true); return; }
    F.water = +(F.water + v).toFixed(1); F.stirred = false; beep('low');
    if (F.water > VOL() + 8) say(`⚠ The meniscus is now ${fx(F.water - VOL(), 0)} mL above the ${VOL()} mL mark. A volumetric flask cannot be corrected: discard and remake.`, true);
    else if (F.water >= VOL() - 8) say(`The meniscus is on the ${VOL()} mL mark. Mix with the glass rod, then label the flask.`);
    else say(`Flask now holds about ${fx(F.water, 0)} mL.`);
  };
  PB.label = function (force) {
    const F = S.flask;
    if (F.cloudy) { say('A cloudy (precipitated) solution cannot be used. Discard it.', true); return; }
    if (Math.abs(F.water - VOL()) > 8) { say(`Make up exactly to the ${VOL()} mL mark first.`, true); return; }
    if (!F.stirred) { say('Mix the solution first (glass rod).', true); return; }
    const miss = ORDER().filter(k => !(F.salts[k] > 0));
    const off = ORDER().filter(k => F.salts[k] > 0 && Math.abs(dev(k)) > 0.05);
    if (!force && (miss.length || off.length)) { S.sel = { kind: 'flaskCheck', miss, off }; say('Check your weighings against the composition before you label.', true); redraw(); return; }
    F.labelled = true; S.sel = null; beep('done');
    say(`Flask labelled “${PSS()} solution, ${LITRES()} L”. Use it for the dilutions, the dissection dish and the reservoir.`);
    redraw(); refreshChecklist();
  };
  PB.discard = function () {
    const b = S.flask.batch + 1;
    S.flask = { water: 0, salts: {}, order: [], cloudy: false, stirred: true, labelled: false, used: 0, batch: b };
    S.sel = null; S.boat = null; say('Flask emptied and rinsed. Start again with water and the salts.'); redraw(); refreshChecklist();
  };
  const isStock = s => s === 'stock' || /^stock:\d+$/.test(s);
  const stOf = s => STOCK(s === 'stock' ? 0 : +s.split(':')[1]);
  PB.srcName = s => isStock(s) ? `${stOf(s).name.toLowerCase()} stock ${stOf(s).strength}` : s === 'pss' ? PSS() : s === 'test' ? 'the test solution (unknown)' : `tube ${s} (${TUBES()[s].short})`;
  PB.srcConc = s => isStock(s) ? stOf(s).conc : s === 'pss' ? 0 : s === 'test' ? (PB.cfg.testConc ? PB.cfg.testConc() : 0) : PB.tubeConc(s);
  PB.pipSource = function (src) {
    if (S.pip) { say('The pipette is already filled: dispense it into a tube or discard it.', true); return; }
    if (src === 'pss' && !PB.ready()) { say(`Prepare and label the ${PSS()} solution first.`, true); return; }
    if (TKEYS().includes(src) && S.tubes[src].vol <= 0) { say('That tube is empty.', true); return; }
    S.sel = { kind: 'pipette', src };
    say(`Pipette from ${PB.srcName(src)}. Choose the pipette and enter the volume to draw up.`);
    redraw();
  };
  PB.drawPip = function () {
    const src = S.sel.src, v = parseFloat($('inPip').value), size = $('pipSize').value;
    const max = size === '1' ? 1 : 10, step = size === '1' ? 0.01 : 0.1;
    if (!(v > 0)) { say('Enter a volume.', true); return; }
    if (v > max) { say(`A ${max} mL pipette cannot hold ${v} mL. Use the larger pipette or pipette twice.`, true); return; }
    const vr = Math.round(v / step) * step;
    if (Math.abs(vr - v) > 1e-6) say(`The ${max} mL pipette is graduated in ${step} mL: you drew ${+vr.toFixed(2)} mL.`, true);
    if (!(vr > 0)) return;
    if (TKEYS().includes(src)) {
      if (S.tubes[src].vol < vr) { say('Not enough solution in that tube.', true); return; }
      if (!S.tubes[src].mixed) say('Tube not mixed before pipetting: the concentration you draw is uneven.', true);
      const c = PB.tubeConc(src) * (S.tubes[src].mixed ? 1 : 0.6 + Math.random() * 0.8);
      PB.tubeTake(src, vr); S.pip = { src, vol: +vr.toFixed(2), conc: c };
    } else { if (src === 'pss') PB.take(vr); S.pip = { src, vol: +vr.toFixed(2), conc: PB.srcConc(src) }; }
    S.sel = null; beep('tick');
    say(`${S.pip.vol} mL of ${PB.srcName(src)} drawn up to the mark. Click the test tube to deliver it.`);
    redraw();
  };
  function dispense(k) {
    const t = S.tubes[k], p = S.pip;
    if (t.vol + p.vol > TUBE_MAX()) { say(`The tube would overflow (${TUBE_MAX()} mL max).`, true); return; }
    t.vol = +(t.vol + p.vol).toFixed(2); t.drug += p.vol * p.conc;
    t.parts.push(`${p.vol} mL ${isStock(p.src) ? stOf(p.src).name.toLowerCase() + ' ' + stOf(p.src).strength : p.src === 'pss' ? PSS() : 'tube ' + p.src}`);
    t.mixed = false; S.pip = null; beep('ok');
    say(`Delivered into tube ${k}. It now holds ${fx(t.vol, 2)} mL. Mix by inversion when complete.`);
  }
  PB.mixTube = function (k) { S.tubes[k].mixed = true; beep('tick'); say(`Tube ${k} stoppered and inverted 10 times: mixed.`); redraw(); refreshChecklist(); };
  PB.emptyTube = function (k) { S.tubes[k] = { vol: 0, drug: 0, parts: [], mixed: true }; say(`Tube ${k} emptied and rinsed.`); redraw(); refreshChecklist(); };

  // ---------------------------------------------------------------- the live bench drawing
  PB.dyn = function () {
    const F = S.flask, y = flaskLevelY(Math.min(F.water, VOL() * 1.05));
    const liq = $('flLiq'); if (!liq) return;
    liq.setAttribute('y', y); liq.setAttribute('height', 432 - y);
    const cl = $('flCloud'); cl.setAttribute('y', y); cl.setAttribute('height', 432 - y);
    cl.setAttribute('opacity', F.cloudy ? .85 : (!F.stirred && Object.keys(F.salts).length ? .25 : 0));
    $('flLabel').innerHTML = F.labelled ? `<rect x="612" y="330" width="62" height="38" fill="#fff" stroke="#16a34a" transform="rotate(-4 643 349)"/><text x="643" y="344" font-size="${PSS().length > 9 ? 6.4 : 8}" text-anchor="middle" font-weight="800" fill="#166534" transform="rotate(-4 643 349)">${PSS().toUpperCase()}</text><text x="643" y="355" font-size="6" text-anchor="middle" fill="#334155" transform="rotate(-4 643 349)">${LITRES()} L • batch ${F.batch}</text><text x="643" y="363" font-size="5.5" text-anchor="middle" fill="#64748b" transform="rotate(-4 643 349)">${PB.left() < VOL() ? fx(PB.left(), 0) + ' mL left' : 'today'}</text>` : '';
    $('balDisp').textContent = S.boat ? S.boat.g.toFixed(3) : '0.000';
    $('boatG').innerHTML = S.boat ? `<path d="M300 326 l62 0 l-6 -9 l-50 0 z" fill="#f1f5f9" stroke="#94a3b8"/>${S.boat.g > 0 ? `<ellipse cx="331" cy="318" rx="${Math.min(22, 6 + Math.sqrt(S.boat.g) * 5)}" ry="${Math.min(5, 1.5 + Math.sqrt(S.boat.g))}" fill="#fff" stroke="#e2e8f0"/>` : ''}` : '';
    TKEYS().forEach(k => { const t = S.tubes[k], h = Math.min(122, t.vol * 7.4), e = $('tl' + k); if (e) { e.setAttribute('y', 300 + 122 - h); e.setAttribute('height', h); e.setAttribute('opacity', t.mixed ? .85 : .55); } });
    $('pipG').innerHTML = S.pip ? `<g filter="url(#sh2)"><rect x="770" y="40" width="7" height="230" rx="3" fill="url(#glass)" stroke="#64748b" transform="rotate(20 773 155)"/><rect x="771" y="${230 - Math.min(170, S.pip.vol * 17)}" width="5" height="${Math.min(170, S.pip.vol * 17)}" fill="#bfdbfe" transform="rotate(20 773 155)"/>${tag(840, 60, `pipette: ${S.pip.vol} mL ${isStock(S.pip.src) ? stOf(S.pip.src).name.toLowerCase() : S.pip.src === 'pss' ? PSS() : 'tube ' + S.pip.src}`)}</g>` : '';
    const halo = $('selHalo');
    if (halo) {
      const sel = S.sel; let hb = '';
      const n = ORDER().length, gap = n > 7 ? Math.floor(574 / n) : 82;
      if (sel && sel.kind === 'salt') { const i = ORDER().indexOf(sel.key); hb = `<rect x="${16 + i * gap}" y="40" width="70" height="130" rx="8" fill="none" stroke="#f59e0b" stroke-width="3"/>`; }
      if (sel && sel.kind === 'water') hb = `<rect x="34" y="244" width="170" height="194" rx="10" fill="none" stroke="#f59e0b" stroke-width="3"/>`;
      halo.innerHTML = hb;
    }
  };
  PB.onStation = () => PB.dyn();

  // ---------------------------------------------------------------- the context panel
  // the recipe, always in view while the solution is being made: grams of each salt in one litre
  const formula = () => `<div class="pss-rx"><b>${PSS()} formula, g per litre</b><ul>${ORDER().map(k => {
    const cur = S.sel && S.sel.kind === 'salt' && S.sel.key === k, inFlask = S.flask.salts[k] > 0;
    return `<li class="${cur ? 'cur' : ''}${inFlask ? ' in' : ''}"><span>${RX()[k].f}${inFlask ? ' ✓' : ''}</span><span>${RX()[k].g}</span></li>`;
  }).join('')}</ul><p>Mass to weigh = g per litre × ${LITRES()} L. Add ${RX()[C('lastSalt', 'CaCl2')].f} last.</p></div>`;
  PB.ctx = () => ctxBody() + (S.flask.labelled ? '' : formula());
  function ctxBody() {
    const sel = S.sel, F = S.flask;
    if (sel && sel.kind === 'water') return `<b>Distilled water → volumetric flask</b><div class="row">Volume <input id="inWater" class="xb-in" inputmode="decimal" placeholder="mL"> mL <button class="xb-btn" onclick="pbPour()">Pour</button></div><p style="color:#64748b;margin-top:6px">Flask holds ${fx(F.water, 0)} mL. Fill most of the way first; finish dropwise to the ${VOL()} mL mark.</p>`;
    if (sel && sel.kind === 'salt') {
      const r = RX()[sel.key];
      return `<b>${r.name} (${r.f})</b><div class="row"><button class="xb-btn sec" ${S.tared ? 'disabled' : ''} onclick="pbAct('balance')">1 · Boat on balance &amp; TARE</button></div>
        <div class="row">2 · Mass <input id="inMass" class="xb-in" inputmode="decimal" placeholder="g" ${S.tared ? '' : 'disabled'}> g <button class="xb-btn" ${S.tared && !(S.boat && S.boat.g) ? '' : 'disabled'} onclick="pbWeigh()">Weigh out</button></div>
        <div class="row"><button class="xb-btn" ${S.boat && S.boat.g ? '' : 'disabled'} onclick="pbAct('flask')">3 · Transfer to flask</button></div>
        <p style="color:#64748b;margin-top:6px">Already in flask: ${fx(F.salts[sel.key] || 0, 3)} g. Work out the mass for ${LITRES()} L from the formula.</p>`;
    }
    if (sel && sel.kind === 'flaskCheck') return `<b>Check before labelling</b><p style="margin:6px 0;color:#9f1239">${sel.miss.length ? 'Not added: ' + sel.miss.map(k => RX()[k].f).join(', ') + '. ' : ''}${sel.off.length ? 'Weighed amount does not fit ' + LITRES() + ' L for: ' + sel.off.map(k => RX()[k].f).join(', ') + '.' : ''}</p><p style="color:#64748b">A wrong ${PSS()} changes how the tissue behaves.</p><div class="row"><button class="xb-btn warn" onclick="pbDiscard()">Discard &amp; remake</button><button class="xb-btn sec" onclick="pbLabel(true)">Label anyway</button></div>`;
    if (sel && sel.kind === 'pipette') return `<b>Pipette from ${PB.srcName(sel.src)}</b><div class="row"><select id="pipSize" class="xb-in" style="width:auto"><option value="1">1 mL graduated (0.01)</option><option value="10" selected>10 mL graduated (0.1)</option></select></div><div class="row">Draw up <input id="inPip" class="xb-in" inputmode="decimal" placeholder="mL"> mL <button class="xb-btn" onclick="pbDrawPip()">Draw</button></div><p style="color:#64748b;margin-top:6px">Use C₁V₁ = C₂V₂. Rubber bulb only: never mouth-pipette.</p>`;
    if (sel && sel.kind === 'tube') {
      const k = sel.key, tb = S.tubes[k];
      return `<b>Tube ${k}: labelled ${TUBES()[k].label}</b><p style="margin:4px 0">${tb.vol > 0 ? `${fx(tb.vol, 2)} mL: ${tb.parts.join(' + ')}${tb.mixed ? '' : ' <span class="flag">not mixed</span>'}` : 'Empty.'}</p><div class="row"><button class="xb-btn" ${tb.vol > 0 && PB.ready() ? '' : 'disabled'} onclick="pbPipSource('${k}')">Pipette from this tube</button><button class="xb-btn sec" ${tb.vol > 0 ? '' : 'disabled'} onclick="pbMixTube('${k}')">Stopper &amp; invert to mix</button><button class="xb-btn sec" ${tb.vol > 0 ? '' : 'disabled'} onclick="pbEmptyTube('${k}')">Empty</button></div>`;
    }
    if (S.pip) return `<b>Pipette holds ${S.pip.vol} mL</b> of ${PB.srcName(S.pip.src)}.<p style="color:#64748b">Click a test tube to deliver it.</p><div class="row"><button class="xb-btn sec" onclick="S.pip=null;say('Pipette emptied.');pbRedraw()">Discard</button></div>`;
    return `<b>Volumetric flask</b><p style="margin:4px 0">${F.water > 0 ? `≈ ${fx(F.water, 0)} mL` : 'Empty'}${Object.keys(F.salts).length ? ' • ' + ORDER().filter(k => F.salts[k]).map(k => `${RX()[k].f} ${fx(F.salts[k], 3)} g`).join(', ') : ''}${F.cloudy ? ' • <b style="color:#b91c1c">precipitated</b>' : ''}${F.labelled ? ' • <b style="color:#15803d">labelled</b>' : ''}</p>
      <div class="row"><button class="xb-btn" ${F.labelled || F.water <= 0 ? 'disabled' : ''} onclick="pbLabel(false)">Label as ${PSS()}</button><button class="xb-btn sec" ${F.labelled ? '' : 'disabled'} onclick="pbPipSource('pss')">Pipette ${PSS()}</button><button class="xb-btn sec" ${F.water > 0 ? '' : 'disabled'} onclick="if(confirm('Discard the contents of the flask?')) pbDiscard()">Discard</button></div>
      <p style="color:#64748b;margin-top:6px">Click a bottle, the water carboy, ${STOCKS().length > 1 ? 'one of the drug stock vials' : 'the ' + STOCK().name.toLowerCase() + ' stock vial'} or a test tube to work with it.</p>`;
  }

  // ---------------------------------------------------------------- checklist
  PB.steps = function () {
    const st = PB.cfg.station;
    const saltsIn = () => ORDER().every(k => S.flask.salts[k] > 0);
    const saltsRight = () => ORDER().every(k => Math.abs(dev(k)) <= 0.05);
    return [
      { g: 'Solutions', st, t: () => `Weigh every salt of the ${PSS()} solution`, done: saltsIn, how: () => `For ${LITRES()} L multiply each per-litre mass by ${LITRES()}. Boat on the balance, TARE, weigh, transfer.`, tg: () => { const k = ORDER().find(x => !(S.flask.salts[x] > 0)); return k ? ['salt:' + k] : []; } },
      { g: 'Solutions', st, t: () => `Add ${RX()[C('lastSalt', 'CaCl2')].f} last and make up to the mark`, done: () => S.flask.water >= VOL() - 8 && S.flask.water <= VOL() + 8 && !S.flask.cloudy, how: () => `Dissolve the other salts in about ${Math.round(VOL() * 0.75)} mL first, add the ${RX()[C('lastSalt', 'CaCl2')].f} to the diluted solution, then make up to ${VOL()} mL.`, tg: () => ['water'] },
      { g: 'Solutions', st, t: () => `Stir and label the flask`, done: () => S.flask.labelled, how: 'Stir with the glass rod until nothing is left undissolved, then label the flask.', tg: () => [S.flask.stirred ? 'flask' : 'rod'] },
      { g: 'Solutions', st, t: () => `Make the dilutions: ${TKEYS().map(k => TUBES()[k].short).join(' and ')}`, done: () => TKEYS().every(k => PB.tubeOK(k)), how: () => `C₁V₁ = C₂V₂ from the ${STOCKS().length > 1 ? 'matching drug stock' : STOCK().strength + ' stock'}, made up with ${PSS()}. Mix each tube by inversion.`, tg: () => { const k = TKEYS().find(x => !PB.tubeOK(x)); return k ? ['tube:' + k, 'stock'] : []; } },
      { g: 'Solutions', st, t: 'Weighings right for the volume made', info: true, done: saltsRight, how: () => `Every salt should be within 5% of its target for ${LITRES()} L.`, tg: () => [] }
    ];
  };

  // the page's buttons call these
  window.pbAct = (a, arg) => { PB.act(a, arg); redraw(); refreshChecklist(); };
  window.pbPour = () => { PB.pourWater(); redraw(); refreshChecklist(); };
  window.pbWeigh = () => PB.weighOut();
  window.pbLabel = f => PB.label(f);
  window.pbDiscard = () => PB.discard();
  window.pbDrawPip = () => PB.drawPip();
  window.pbPipSource = s => PB.pipSource(s);
  window.pbMixTube = k => PB.mixTube(k);
  window.pbEmptyTube = k => PB.emptyTube(k);
  window.pbRedraw = () => { redraw(); refreshChecklist(); };
})();
