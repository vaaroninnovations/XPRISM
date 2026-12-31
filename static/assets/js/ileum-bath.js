// Isolated ileum in an organ bath: reservoir and taps, thermostatic water jacket, aerator,
// tissue holder, isotonic frontal writing lever, smoked-drum kymograph and record strip.
// Taken from the module 14 bench so every organ-bath practical works the same way.
// A module sets IB.cfg, merges IB.fresh() into its state S, and calls IB.scene(), IB.act(),
// IB.frame(dt, dtR), IB.dyn(dtR), IB.ctx(), IB.afterCtx(), IB.steps() and IB.onStation().
// Needs lab-core.js, lab-bench.js, lab-micro.js and invivo-bench.js (say, lbl, tag, room).
(function () {
    const IB = window.IB = { cfg: null };
    const BX = 330, BW = 80, BTOP = 250, BBOT = 440;           // inner bath
    const JX0 = 300, JX1 = 440, JY0 = 226, JY1 = 470;          // outer water jacket
    const levelY = L => BBOT - 4 - L * 7.2;
    const PIV = [455, 245], SHORT = 83, LONG = 425, DMM = 1.6, PENX = PIV[0] + LONG;
    const HOOK = [372, 428];
    const BATH_FILM = 1.5;
    const SPEEDS_K = [{ k: 'slow', mm: 0.25, label: 'Slowest  0.25 mm/s' }, { k: 'med', mm: 1.25, label: 'Medium  1.25 mm/s' }, { k: 'fast', mm: 5, label: 'Fast  5 mm/s' }];
    const LOADS = [0.25, 0.5, 1, 2];
    const CONTACTS = ['away from paper', 'light touch', 'pressed firmly', 'pressed hard'];
    const ROOM_T = 24;
    const R1 = v => Math.round(v * 10) / 10;
    let RULER_X = null, RULER_DRAG = false;   // the ruler on the record strip
    // how good the salt solution in the bath is. A module whose student makes the solution
    // passes cfg.pssQuality (PB.quality); the default is a ready-made bottle from the store.
    const pssQuality = () => (IB.cfg && IB.cfg.pssQuality ? IB.cfg.pssQuality() : { resp: 1, viab: 0, tone: 0, spont: 1 });
    IB.LOADS = LOADS; IB.CONTACTS = CONTACTS; IB.SPEEDS_K = SPEEDS_K;
    IB.tdef = k => IB.cfg.tubes.find(t => t.k === k);
    // every label the bench shows comes from these, so one engine serves every tissue
    const C = (k, d) => { const v = IB.cfg ? IB.cfg[k] : undefined; return v === undefined ? d : v; };
    const PSS = () => C('pss', 'Tyrode');                 // the physiological salt solution
    const TIS = () => C('tissue', 'ileum');               // the tissue in the bath
    const TLO = () => C('tempLo', 32), THI = () => C('tempHi', 37);
    const LOAD = () => C('load', 0.5);                    // resting load the practical calls for
    const UNITS = () => C('units', '\u00b5g/mL');
    const BLK = () => C('blocker', 'atropine');
    // the blocker concentration as the module wants it read: µg/mL by default, molar for a Schild plot
    const BLKF = c => IB.cfg.blkFmt ? IB.cfg.blkFmt(c) : `${fx(c, 3)} µg/mL`;
    // cfg.blockerVials: a tray of antagonists, each { name, sub, str, stock }. The bench shows the tray
    // and the reservoir panel lists the bottles, because three labels will not fit on one vial.
    const VIALS = () => IB.cfg.blockerVials || null;
    IB.blkFmt = BLKF;
    const tisArt = (x, y0, y1, w) => (IB.cfg && IB.cfg.tissueArt ? IB.cfg.tissueArt : labIleum)(x, y0, y1, w);

    IB.srcName = k => k === 'test' ? 'the test solution' : IB.tdef(k).label;
    IB.redraw = () => { if (S.station === IB.cfg.station) dyn3(0); if (IB.cfg.redraw) IB.cfg.redraw(); };
    IB.fresh = () => ({
      res: { vol: 0, atr: 0 },
      bath: { L: 0, inlet: false, drain: false, ag: 0, agSrc: null, atr: 0, overflowWarned: false, lowT: 0 },
      heat: { on: false, set: 37, T: ROOM_T },
      air: 0,
      kymo: { paper: false, glazed: false, speed: null, run: false, x: 0 },
      mount: { held: false, hook: false, lowered: false, lever: false, load: null, level: 2, contact: 0, at: null },
      tis: { h: 0, hp: 0, Sd: 0, Rd: 0, fPk: 0, expo: 0, viab: 1, sens: 0.9 + Math.random() * 0.2, noise: 1, spA: 0, spT: 99, ph: Math.random() * 6, hypox: 0 },
      equil: { washes: [], done: false },
      lastRefill: null, washesSince: 0, blkKind: null,
      bsyr: { held: false, vol: 0, src: null, conc: 0, drawVol: 0.1 },
      watch: { run: false, t: 0 },
      trace: [[0, 0]], marks: [], recs: [], open: null, washLog: [],
      // the piece of tissue the technician has cleaned and tied, waiting in a dish of salt solution
      gp: { piece: true, ties: [1, 1], seg: 'distal', squeezed: 0, pieceFlags: [], flushed: 2 }
    });
    IB.DEFS = `<defs>${LAB_DEFS}
      <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="3" dy="5" stdDeviation="4" flood-color="#000" flood-opacity=".38"/></filter>
      <filter id="sh2" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity=".45"/></filter>
      <filter id="blur1"><feGaussianBlur stdDeviation="1"/></filter>
      <filter id="blur3"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter>
      <filter id="woodF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .25" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  0 0 0 .55 0"/></filter>
      <filter id="furD" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .07" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .22  0 0 0 0 .14  0 0 0 0 .07  1.6 0 0 0 -.72"/></filter>
      <filter id="furL" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7 .06" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .98  0 0 0 0 .93  1.5 0 0 0 -.75"/></filter>
      <filter id="musF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .08  0 0 0 0 .1  0 0 0 .35 0"/></filter>
      <filter id="gutF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="12"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .2  0 0 0 0 .18  0 0 0 .22 0"/></filter>
      <filter id="smokeF" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .6  0 0 0 0 .6  0 0 0 .09 0"/></filter>
      
      <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d3946"/><stop offset="1" stop-color="#27323e"/></linearGradient>
      
      
      
      
      <linearGradient id="enamel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f6e5a"/><stop offset=".5" stop-color="#2f5a48"/><stop offset="1" stop-color="#1d3b2f"/></linearGradient>
      <linearGradient id="enamelB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5e7eb"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#94a3b8"/></linearGradient>
      
      
      
      
      
      <linearGradient id="amber" x1="0" x2="1"><stop offset="0" stop-color="#3b1d06"/><stop offset=".3" stop-color="#9a5a17"/><stop offset=".5" stop-color="#b8752a"/><stop offset="1" stop-color="#3b1d06"/></linearGradient>
      <linearGradient id="hdpe" x1="0" x2="1"><stop offset="0" stop-color="#cbd5e1"/><stop offset=".4" stop-color="#f8fafc"/><stop offset="1" stop-color="#94a3b8"/></linearGradient>
      <linearGradient id="drumShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset=".18" stop-color="#000" stop-opacity=".15"/><stop offset=".42" stop-color="#fff" stop-opacity=".07"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient>
      <linearGradient id="rubber" x1="0" x2="1"><stop offset="0" stop-color="#7f1d1d"/><stop offset=".5" stop-color="#b45309"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient>
      <linearGradient id="wax" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3530"/><stop offset="1" stop-color="#25211d"/></linearGradient>
      <radialGradient id="venter" cx=".5" cy=".45" r=".62"><stop offset="0" stop-color="#fdf8ee"/><stop offset=".65" stop-color="#f1e5cc"/><stop offset="1" stop-color="#d6bf95"/></radialGradient>
      <radialGradient id="ginger" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#d08a45"/><stop offset=".7" stop-color="#a5622a"/><stop offset="1" stop-color="#6e3b14"/></radialGradient>
      <radialGradient id="darkFur" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#4b3b30"/><stop offset="1" stop-color="#1f1712"/></radialGradient>
      <radialGradient id="pinkSkin" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f6c9c0"/><stop offset="1" stop-color="#d98f86"/></radialGradient>
      <linearGradient id="muscle" x1="0" x2="1"><stop offset="0" stop-color="#8f1d24"/><stop offset=".25" stop-color="#c8464a"/><stop offset=".55" stop-color="#d9605d"/><stop offset=".8" stop-color="#b9363c"/><stop offset="1" stop-color="#7c1820"/></linearGradient>
      <linearGradient id="ileum" x1="0" x2="1"><stop offset="0" stop-color="#b9786a"/><stop offset=".22" stop-color="#eab8a8"/><stop offset=".5" stop-color="#f8d9cc"/><stop offset=".78" stop-color="#e3a796"/><stop offset="1" stop-color="#a86a5c"/></linearGradient>
      <radialGradient id="liverG" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#a5453a"/><stop offset=".6" stop-color="#6e2018"/><stop offset="1" stop-color="#40100b"/></radialGradient>
      <radialGradient id="stomG" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f1dcd4"/><stop offset="1" stop-color="#c79a8f"/></radialGradient>
      <radialGradient id="cavityG" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#6b1d1f"/><stop offset="1" stop-color="#2e0a0b"/></radialGradient>
      <radialGradient id="eyeG" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#6b5a52"/><stop offset=".5" stop-color="#1f1612"/><stop offset="1" stop-color="#050302"/></radialGradient>
      <radialGradient id="lcd" cx=".5" cy=".5" r=".8"><stop offset="0" stop-color="#c7d9b4"/><stop offset="1" stop-color="#9fb58a"/></radialGradient>
      <linearGradient id="plasticW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
      <clipPath id="drumClip"><rect x="712" y="64" width="206" height="402" rx="4"/></clipPath>
    </defs>`;
    function bathHist() { const b = S.bath; return b.ag / (b.L + BATH_FILM); }
    function bathAtr() { const b = S.bath; return b.atr / (b.L + BATH_FILM); }
    // the antagonist at the receptors lags the bath: it needs minutes of contact to equilibrate (t½ ≈ 2.8 min on,
    // slower off), so a dose given straight after the blocker goes in is not yet fully antagonised
    const shiftOf = x => IB.cfg.shift ? IB.cfg.shift(x) : (x > 5 ? 1 + (x - 5) * 0.08 : 1);   // dose ratio at blocker level x
    function tisAtr() { const v = S.tis.atrEq; return v === undefined ? bathAtr() : v; }
    function fracResp() {
      const c = bathHist(); if (c <= 0) return 0;
      // a module may give its own antagonist: cfg.shift(blocker concentration) is the dose ratio.
      // The default is the module 14 bench, where atropine blocks H1 only weakly and at high concentration.
      const e0 = IB.cfg.ec50For ? IB.cfg.ec50For(S.bath.agSrc) : IB.cfg.ec50;
      const ec = e0 * shiftOf(tisAtr());
      return Math.pow(c, IB.cfg.hill) / (Math.pow(c, IB.cfg.hill) + Math.pow(ec, IB.cfg.hill));
    }
    function tempF(T) { if (T <= 22) return 0.12; if (T < 32) return 0.12 + 0.88 * Math.pow((T - 22) / 10, 1.4); if (T <= 38) return 1; return Math.max(0.25, 1 - (T - 38) * 0.2); }
    function tissueGain() {
      const T = S.tis, m = S.mount, H = S.heat, q = pssQuality();
      const eqT = m.at === null ? 0 : S.t - m.at;
      const eqF = 0.6 + 0.4 * Math.min(1, eqT / 1800);
      const loadF = m.load == null ? 0.85 : m.load === LOAD() ? 1 : m.load < LOAD() ? 0.9 : m.load >= LOAD() * 4 ? 0.58 : 0.8;
      const drift = Math.exp(-Math.max(0, eqT - 1800) / C('driftT', 3600 * 6));   // slow loss of sensitivity over the session;
      // a module sets cfg.driftT: a Vane fundus strip holds its sensitivity far longer than a length of ileum
      const segF = S.gp.seg === 'proximal' ? 0.62 : 1;
      const sq = (1 - 0.18 * Math.min(3, S.gp.squeezed)) * (S.gp.pieceFlags.includes('unflushed') ? 0.9 : 1);
      const emax = IB.cfg.emaxFor ? IB.cfg.emaxFor(S.bath.agSrc) : IB.cfg.emax;   // a partial agonist has a lower ceiling
      return emax * T.sens * drift * T.viab * eqF * q.resp * tempF(H.T) * loadF * segF * sq;
    }
    function stepTissue(dt) {
      const T = S.tis, b = S.bath, m = S.mount, H = S.heat;
      // the jacket water (and so the bath) follows the circulator
      const target = H.on ? H.set : ROOM_T;
      H.T += (target - H.T) * (1 - Math.exp(-dt / (H.on ? 210 : 900)));
      if (!m.lowered) { T.h = 0; return; }
      { const ba = bathAtr(), eq = T.atrEq || 0; T.atrEq = eq + (ba - eq) * (1 - Math.exp(-dt / (ba >= eq ? 240 : 480))); }
      const f = fracResp();
      // fade during exposure; recovery debt after wash-out (tachyphylaxis if the cycle is too short)
      T.Sd += (0.2 * f - T.Sd) * (1 - Math.exp(-dt / 90));
      if (f > T.fPk) T.fPk = f;
      if (f > 0.02) T.expo += dt;
      if (T.fPk > 0.04 && f < 0.4 * T.fPk) { T.Rd = Math.max(T.Rd, 0.35 * T.fPk * (1 + Math.max(0, (T.expo - 35) / 35))); T.fPk = f; T.expo = 0; }
      T.Rd *= Math.exp(-dt / 60);
      // viability: aeration, drying, salt-solution quality, temperature, overload
      const q = pssQuality();
      let dv = 0.000005 + q.viab;
      if (S.air === 0) { T.hypox += dt; if (T.hypox > 90) dv += 0.0005; } else T.hypox = Math.max(0, T.hypox - dt * 2);
      if (b.L < 13) { b.lowT += dt; if (b.lowT > 20) dv += 0.004; } else b.lowT = 0;
      if (H.T > 39.5) dv += 0.0004 * (H.T - 39.5);
      if (m.load === 2) dv += 0.00008;
      T.viab = Math.max(0.05, T.viab - dv * dt);
      let Ht = tissueGain() * T.noise * f * (1 - T.Sd) * (1 - T.Rd) + q.tone;
      const tau = Ht > T.h ? (H.T >= 32 ? 4 : 8) : 6;
      T.h += (Ht - T.h) * (1 - Math.exp(-dt / tau));
      // spontaneous activity: pendular movements + cholinergic spasms (myenteric plexus) unless atropinised
      // cfg.spasmF scales them: a tissue with no myenteric plexus of its own gets none
      if (T.spT > 40 && tisAtr() < 0.05 && Math.random() < dt / 70) { T.spT = 0; T.spA = rnd(4, 11) * (H.T > 34 ? 1.2 : 0.8) * C('spasmF', 1); }
      T.spT += dt;
    }
    function spontAmp() {
      const m = S.mount, q = pssQuality(), H = S.heat.T, eqT = m.at === null ? 0 : S.t - m.at;
      // cfg.spontBlock lets a module say which of its antagonists actually quiets the rhythm
      const blkF = IB.cfg.spontBlock ? IB.cfg.spontBlock(tisAtr()) : (tisAtr() >= 0.05 ? 0.35 : 1.1);
      let A = C('spontF', 1) * blkF * q.spont * (S.gp.seg === 'proximal' ? 1.8 : 1) * (S.gp.pieceFlags.includes('unflushed') ? (S.gp.flushed ? 1.3 : 1.7) : 1) * (S.gp.pieceFlags.includes('mesentery left') ? 1.3 : 1);
      A *= H < 30 ? 0.4 : H < 34 ? 0.8 : H <= 37.5 ? 1.2 : 1.5;
      if (eqT < 1800) A *= 1 + (1 - eqT / 1800) * 0.8;
      return A * Math.min(1, S.tis.viab + 0.2);
    }
    function spont() {
      const T = S.tis, A = spontAmp();
      let s = A * (0.6 * Math.sin(2 * Math.PI * S.t / 7 + T.ph) + 0.4 * Math.sin(2 * Math.PI * S.t / 19)) + A * 0.6;
      if (T.spT < 14) s += T.spA * (T.spT < 2 ? T.spT / 2 : Math.exp(-(T.spT - 2) / 4));
      return s;
    }
    // what reaches the paper: friction, levelling, aeration flutter, stick-slip
    function penHeight() {
      const m = S.mount, T = S.tis;
      if (!m.lever) return 0;
      const fr = [1, 1, 0.86, 0.6][m.contact];
      const lev = 1 - 0.04 * Math.abs(m.level);
      let h = (T.h + spont()) * fr * lev;
      if (m.load === 0.25) h += Math.sin(S.t / 31) * 1.5;          // too light: baseline wanders
      if (S.air >= 4) h += gauss() * (S.air - 3) * 0.7;
      if (m.contact === 3) { if (Math.abs(h - T.hp) < 2.2) h = T.hp; }
      T.hp = h;
      return h;
    }
    function writeTrace(h) {
      const writes = S.kymo.paper && S.mount.contact >= 1 && S.mount.lever;
      if (!writes) return;
      const last = S.trace[S.trace.length - 1];
      if (S.kymo.x - last[0] >= 0.2 || Math.abs(h - last[1]) >= 0.35) S.trace.push([S.kymo.x, h]);
      if (S.trace.length > 40000) S.trace.splice(0, 5000);
    }
    function fluids(dtR) {
      const b = S.bath, r = S.res;
      if (b.inlet) {
        if (r.vol <= 0) { b.inlet = false; say('The reservoir is empty. Refill it before you can fill the bath.', true); }
        else {
          const q = Math.min(3.2 * dtR, r.vol);
          const cA = r.atr / Math.max(r.vol, 1e-9);
          r.atr -= cA * q; r.vol -= q;
          b.L += q; b.atr += cA * q;
          if (b.L > 25) {
            const over = b.L - 25, V = 25 + over + BATH_FILM;
            ['ag', 'atr'].forEach(k => b[k] -= b[k] / V * over);
            b.L = 25;
            if (!b.overflowWarned) { b.overflowWarned = true; say('⚠ The bath is overflowing onto the bench! Close the inlet tap at the 20 mL mark.', true); }
          }
        }
      }
      if (b.drain && b.L > 0) {
        const q = Math.min(4.5 * dtR, b.L), V = b.L + BATH_FILM;
        ['ag', 'atr'].forEach(k => b[k] -= b[k] / V * q);
        b.L -= q;
        if (b.L <= 0.001) { b.L = 0; onDrained(); }
      }
      if (b.inlet && b.L >= 19.5 && b._wasLow) { b._wasLow = false; onRefilled(); }
      if (b.L < 5) b._wasLow = true;
      if (b.L < 24) b.overflowWarned = false;
    }
    function onDrained() {
      if (S._drainNoted) return; S._drainNoted = true;
      if (S.open && !S.open.washT) { S.open.washT = S.t; S.open.contactS = S.t - S.open.injT; }
    }
    function onRefilled() {
      S._drainNoted = false;
      S.washesSince++;
      S.lastRefill = S.t;
      if (S.open && S.open.washT) S.open.washes = (S.open.washes || 0) + 1;
      if (S.mount.lowered) { S.equil.washes.push(S.t); S.washLog.push(S.t); }
      if (S.open && (S.open.washes >= 2 || (S.open.washes >= 1 && fracResp() < 0.03))) closeResponse();
      drawStrip();
    }
    function trackResponse(h) {
      const o = S.open; if (!o) return;
      if (!o.washT) { if (h - o.base > o.peak) o.peak = h - o.base; }
      if (o.washT && !o.closed && fracResp() < 0.01 && S.bath.L > 15) closeResponse();
    }
    function closeResponse() {
      const o = S.open; if (!o || o.closed) return;
      o.closed = true; o.x1 = S.kymo.x;
      o.peak = Math.max(0, R1(o.peak));
      if (o.contactS < 22) o.flags.push('short contact');
      if (o.contactS > 42) o.flags.push('long contact');
      S.open = null;
      renderNotebook(); drawStrip(); if (typeof onRecordClosed === 'function') onRecordClosed(o);
    }
    function tapG(x, y, act, label, open) {
      return `<g class="hot" data-act="${act}">
        <circle cx="${x}" cy="${y}" r="11" fill="url(#glass)" stroke="#cbd5e1" stroke-width="1.5"/>
        <g id="${act}Key" transform="rotate(${open ? 90 : 0} ${x} ${y})"><rect x="${x - 15}" y="${y - 3.5}" width="30" height="7" rx="3" fill="#e2e8f0" stroke="#64748b"/><rect x="${x + 9}" y="${y - 5}" width="9" height="10" rx="2" fill="#475569"/></g>
        ${act === 'drain' ? lbl(x - 16, y + 4, label, { s: 8.5, c: '#e2e8f0', a: 'end' }) : lbl(x, y + 25, label, { s: 8.5, c: '#e2e8f0' })}
      </g>`;
    }
    function sceneBath() {
      let s = room(530);
      s += labShadows([[85, 528, 72], [196, 530, 44], [372, 529, 32], [456, 530, 32], [645, 526, 40], [520, 526, 34]]);
      // wall shelf
      s += `<rect x="20" y="214" width="290" height="10" fill="url(#steelH)" filter="url(#sh2)"/><path d="M32 224 L32 252 L62 224 Z" fill="#475569"/><path d="M298 224 L298 252 L268 224 Z" fill="#475569"/>`;
      // reservoir (Mariotte bottle) for the salt solution
      s += `<g class="hot" data-act="res"><g transform="translate(-18 0)">
        <clipPath id="resClip"><path d="M58 74 Q58 60 74 58 L154 58 Q170 60 170 74 L170 200 Q170 212 158 212 L70 212 Q58 212 58 200 Z"/></clipPath>
        <g clip-path="url(#resClip)"><rect id="resLiq" x="56" y="212" width="116" height="0" fill="url(#liquid)"/></g>
        <path d="M58 74 Q58 60 74 58 L154 58 Q170 60 170 74 L170 200 Q170 212 158 212 L70 212 Q58 212 58 200 Z" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="2.4"/>
        <rect x="98" y="38" width="32" height="22" rx="3" fill="url(#glass)" stroke="#94a3b8"/><rect x="94" y="30" width="40" height="10" rx="3" fill="#7f1d1d"/>
        <rect x="106" y="10" width="5" height="160" fill="url(#glass)" stroke="#94a3b8" stroke-width=".8"/>
        ${[1000, 750, 500, 250].map(v => `<line x1="160" x2="170" y1="${212 - v * 0.148}" y2="${212 - v * 0.148}" stroke="#fde68a" stroke-width="1"/><text x="157" y="${215 - v * 0.148}" font-size="7" text-anchor="end" fill="#fde68a" font-weight="700">${v}</text>`).join('')}
        <rect x="68" y="120" width="8" height="80" rx="4" fill="#fff" opacity=".35"/>
        <g id="resLabel"></g></g>
      </g>${lbl(108, 235, `Reservoir (${PSS()})`, { s: 8.5, c: '#e2e8f0', a: 'start' })}`;
      // the antagonist vial: only on a bench whose module works with a blocker (cfg.blockerVial)
      if (VIALS()) s += `<g class="hot" data-act="atrVial" filter="url(#sh2)">${VIALS().map((v, i) => `<rect x="${152 + i * 13}" y="178" width="11" height="34" rx="2" fill="url(#amber)"/><rect x="${153 + i * 13}" y="174" width="9" height="5" rx="1" fill="#9ca3af"/>`).join('')}<rect x="148" y="214" width="${8 + VIALS().length * 13}" height="4" rx="1" fill="#64748b"/>${lbl(152 + VIALS().length * 6.5, 171, 'ANTAGONISTS', { s: 4.2, w: 800, c: '#fde68a' })}</g>`;
      else if (C('blockerVial', false)) s += `<g class="hot" data-act="atrVial" filter="url(#sh2)"><rect x="160" y="170" width="26" height="42" rx="4" fill="url(#amber)"/><rect x="163" y="164" width="20" height="8" rx="2" fill="#9ca3af"/><rect x="162" y="180" width="22" height="24" fill="#fff"/>${lbl(173, 189, BLK().toUpperCase().slice(0, 11), { s: 4.4, w: 800 })}${lbl(173, 195, C('blockerSub', 'sulphate'), { s: 3.8, w: 500 })}${lbl(173, 201, C('blockerStr', '1 mg/mL'), { s: 4.4, c: '#b91c1c', w: 700 })}</g>`;
      // aquarium air pump on the shelf
      s += `<g filter="url(#sh)"><rect x="196" y="158" width="104" height="54" rx="8" fill="url(#enamel)" stroke="#14281f"/>
            ${lbl(234, 174, 'AQUA-AIR', { s: 8.5, c: '#d1fae5', w: 800 })}${lbl(234, 184, 'aerator pump', { s: 6.5, c: '#a7f3d0', w: 500 })}
            <circle cx="278" cy="178" r="13" fill="url(#steelH)" stroke="#334155"/><line id="airNeedle" x1="278" y1="178" x2="278" y2="168" stroke="#111827" stroke-width="3" stroke-linecap="round"/>
            <g class="hot" data-act="air:-1"><circle cx="212" cy="200" r="8" fill="#1f2937"/>${lbl(212, 203.5, '−', { s: 12, c: '#fff' })}</g>
            <g class="hot" data-act="air:1"><circle cx="286" cy="200" r="8" fill="#1f2937"/>${lbl(286, 203.5, '+', { s: 12, c: '#fff' })}</g>
            <text id="airTxt" x="249" y="203" font-size="8" fill="#fef3c7" text-anchor="middle" font-family="JetBrains Mono">OFF</text></g>
            ${labTube('M300 176 L344 176 Q352 176 352 184 L352 206', 4, { fill: '#bbf7d0' })}${labFlowPath('flowAir', 'M300 176 L344 176 Q352 176 352 184 L352 206', 1.6)}`;
      // retort stand and clamp holding the jacket
      s += `${labStandBase(160, 520, 72, 10)}<rect x="192" y="226" width="9" height="296" fill="url(#steel)"/>
            ${labBoss(186, 292)}<rect x="208" y="298" width="94" height="6" fill="url(#steelH)"/><rect x="294" y="290" width="10" height="22" rx="2" fill="#374151"/>`;
      // thermostatic circulator
      s += `<g filter="url(#sh)"><rect x="20" y="436" width="130" height="92" rx="8" fill="url(#circBody)" stroke="#475569" stroke-width="1.2"/><rect x="24" y="439" width="122" height="2.6" fill="#fff" opacity=".14"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${40 + i * 10}" y="444" width="6" height="2" rx="1" fill="#020617"/>`).join('')}
        <rect x="30" y="452" width="92" height="26" rx="3" fill="#0b0f14" stroke="#334155"/><text id="thAct" x="112" y="472" font-size="17" text-anchor="end" fill="#f87171" font-family="DSEG7, JetBrains Mono, monospace">--.-</text>
        ${lbl(36, 488, 'BATH °C', { s: 6, c: '#94a3b8', a: 'start', w: 700 })}
        <rect x="30" y="492" width="44" height="16" rx="2" fill="#0b0f14"/><text id="thSet" x="70" y="504" font-size="10" text-anchor="end" fill="#fbbf24" font-family="DSEG7, JetBrains Mono, monospace">37.0</text>${lbl(36, 517, 'SET', { s: 6, c: '#94a3b8', a: 'start', w: 700 })}
        <g class="hot" data-act="heat:u"><rect x="80" y="492" width="18" height="16" rx="3" fill="#1f2937"/>${lbl(89, 503.5, '▲', { s: 8, c: '#fff' })}</g>
        <g class="hot" data-act="heat:d"><rect x="102" y="492" width="18" height="16" rx="3" fill="#1f2937"/>${lbl(111, 503.5, '▼', { s: 8, c: '#fff' })}</g>
        <g class="hot" data-act="heat:p"><rect x="126" y="452" width="16" height="26" rx="3" fill="#111827"/><rect id="thRocker" x="128" y="455" width="12" height="10" rx="2" fill="#b91c1c"/></g>
        <circle id="thLed" cx="134" cy="500" r="4" fill="#3f0d0d"/>${lbl(134, 517, 'HEAT', { s: 5.5, c: '#94a3b8', w: 700 })}
      </g>${lbl(85, 548, 'Thermostatic circulator', { s: 8.5, c: '#94a3b8' })}`;
      // jacket water circuit (silicone tubing)
      s += `${labTube('M150 492 L284 492 Q298 492 298 478 L302 462', 6, { fill: '#e2e8f0' })}${labFlowPath('flowJ1', 'M150 492 L284 492 Q298 492 298 478 L302 462', 2.4)}${labTube('M302 240 L176 240 Q166 240 166 250 L166 426 Q166 436 156 436 L140 436', 6, { fill: '#e2e8f0' })}${labFlowPath('flowJ2', 'M302 240 L176 240 Q166 240 166 250 L166 426 Q166 436 156 436 L140 436', 2.4)}`;
      // reservoir line → inlet tap → preheating coil in the jacket → bath
      s += `${labTube('M96 212 L96 232 Q96 240 102 242 L102 404 Q102 420 118 420 L250 420 Q262 420 262 436', 7, { fill: '#bae6fd' })}${labFlowPath('flowIn', 'M96 212 L96 232 Q96 240 102 242 L102 404 Q102 420 118 420 L250 420 Q262 420 262 436', 3)}`;
      // jacket
      s += `<path d="M${JX0} ${JY0} L${JX0} ${JY1 - 14} Q${JX0} ${JY1} ${JX0 + 14} ${JY1} L${JX1 - 14} ${JY1} Q${JX1} ${JY1} ${JX1} ${JY1 - 14} L${JX1} ${JY0}" fill="#0b1220" opacity=".2"/>
        <clipPath id="jacClip"><path d="M${JX0 + 3} ${JY0 + 6} L${JX0 + 3} ${JY1 - 14} Q${JX0 + 3} ${JY1 - 3} ${JX0 + 14} ${JY1 - 3} L${JX1 - 14} ${JY1 - 3} Q${JX1 - 3} ${JY1 - 3} ${JX1 - 3} ${JY1 - 14} L${JX1 - 3} ${JY0 + 6} Z"/></clipPath>
        <rect id="jacW" x="${JX0}" y="${JY0 + 8}" width="${JX1 - JX0}" height="${JY1 - JY0 - 8}" fill="url(#jacketW)" clip-path="url(#jacClip)" opacity=".5"/>`;
      // preheating coil
      s += `<path d="M284 436 L306 436" stroke="url(#glass)" stroke-width="7"/><path d="M284 436 L306 436" stroke="#cbd5e1" stroke-width="1"/>`;
      for (let y = 436; y >= 300; y -= 12) s += `<ellipse cx="315" cy="${y}" rx="10" ry="4" fill="none" stroke="#e2e8f0" stroke-width="2" opacity=".85"/>`;
      s += `<path d="M318 296 L324 296 L324 452 L${BX + 20} 452" fill="none" stroke="#e2e8f0" stroke-width="2.2" opacity=".85"/>`;
      // bath
      s += `<g>
        <path d="M${BX} ${BTOP} L${BX} ${BBOT - 10} Q${BX} ${BBOT + 4} ${BX + 16} ${BBOT + 6} L${BX + 34} ${BBOT + 12} L${BX + 46} ${BBOT + 12} L${BX + BW - 16} ${BBOT + 6} Q${BX + BW} ${BBOT + 4} ${BX + BW} ${BBOT - 10} L${BX + BW} ${BTOP}" fill="#0b1220" opacity=".35"/>
        <clipPath id="bathClip"><path d="M${BX + 3} ${BTOP} L${BX + 3} ${BBOT - 10} Q${BX + 3} ${BBOT + 2} ${BX + 18} ${BBOT + 3} L${BX + BW - 18} ${BBOT + 3} Q${BX + BW - 3} ${BBOT + 2} ${BX + BW - 3} ${BBOT - 10} L${BX + BW - 3} ${BTOP} Z"/></clipPath>
        <g clip-path="url(#bathClip)">
          <rect id="bathLiq" x="${BX}" y="${BBOT}" width="${BW}" height="0" fill="url(#liquid)"/>
          <rect id="bathTint" x="${BX}" y="${BBOT}" width="${BW}" height="0" fill="#c4b5fd" opacity="0"/>
          <ellipse id="menisc" cx="${BX + BW / 2}" cy="${BBOT}" rx="${BW / 2 - 3}" ry="3" fill="#e0f2fe" opacity="0"/>
          <g id="bub"></g>
        </g>
        <g id="tissueG"></g>
        <path d="M${BX} ${BTOP - 4} L${BX} ${BBOT - 10} Q${BX} ${BBOT + 4} ${BX + 16} ${BBOT + 6} L${BX + 34} ${BBOT + 12} L${BX + 46} ${BBOT + 12} L${BX + BW - 16} ${BBOT + 6} Q${BX + BW} ${BBOT + 4} ${BX + BW} ${BBOT - 10} L${BX + BW} ${BTOP - 4}" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="3"/>
        <ellipse cx="${BX + BW / 2}" cy="${BTOP - 4}" rx="${BW / 2}" ry="4" fill="none" stroke="#e2e8f0" stroke-width="1.6"/>
        ${[[20, '20 mL'], [15, '15']].map(([v, t]) => `<line x1="${BX + BW - 18}" x2="${BX + BW - 2}" y1="${levelY(v)}" y2="${levelY(v)}" stroke="#fde68a" stroke-width="1.6"/><text x="${BX + BW - 20}" y="${levelY(v) - 3}" font-size="8" fill="#fef3c7" font-weight="700" text-anchor="end">${t}</text>`).join('')}
      </g>`;
      // jacket glass on top
      s += `<path d="M${JX0} ${JY0} L${JX0} ${JY1 - 14} Q${JX0} ${JY1} ${JX0 + 14} ${JY1} L${JX1 - 14} ${JY1} Q${JX1} ${JY1} ${JX1} ${JY1 - 14} L${JX1} ${JY0}" fill="url(#glass)" opacity=".55" stroke="url(#glassEdge)" stroke-width="3"/>
        <ellipse cx="${(JX0 + JX1) / 2}" cy="${JY0}" rx="${(JX1 - JX0) / 2}" ry="5" fill="none" stroke="#e2e8f0" stroke-width="2"/>
        <rect x="${JX0 + 4}" y="${JY0 + 10}" width="5" height="${JY1 - JY0 - 30}" rx="2.5" fill="#fff" opacity=".35"/>
        <rect x="${JX0 - 6}" y="234" width="8" height="12" rx="2" fill="#cbd5e1"/><rect x="${JX0 - 6}" y="456" width="8" height="12" rx="2" fill="#cbd5e1"/>
        ${lbl(JX1 - 6, JY1 + 13, 'water jacket', { s: 7.5, c: '#fdba74', a: 'end' })}`;
      // temperature probe + cable to circulator
      s += `<path d="M404 252 C420 236 446 246 446 270 L446 534 L150 534 L150 520" fill="none" stroke="#9ca3af" stroke-width="2"/><rect x="399" y="252" width="4" height="168" rx="2" fill="url(#steel)"/><rect x="396" y="246" width="10" height="10" rx="2" fill="#374151"/>`;
      // hit area for the bath (on top of glass)
      s += `<rect class="hot" data-act="bath" x="${BX}" y="${BTOP - 10}" width="${BW}" height="${BBOT - BTOP + 10}" fill="#fff" opacity="0"/>`;
      s += tapG(272, 436, 'inlet', 'inlet', S.bath.inlet) + tapG(BX + 40, 484, 'drain', 'drain', S.bath.drain);
      s += `<path d="M${BX + 40} ${BBOT + 12} L${BX + 40} 473" stroke="#cbd5e1" stroke-width="4"/><path d="M${BX + 40} 495 L${BX + 40} 502" stroke="#cbd5e1" stroke-width="4"/>${labFlowPath('flowOut', `M${BX + 40} 495 L${BX + 40} 526`, 2.6)}
        <g><path d="M346 500 L346 526 Q346 529 350 529 L394 529 Q398 529 398 526 L398 500" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="2"/><rect id="wasteLiq" x="348" y="528" width="48" height="0" fill="#dbeafe" opacity=".7"/>${lbl(372, 546, 'waste', { s: 7.5, c: '#94a3b8' })}</g>`;
      // tissue holder / aerator tube
      s += `<g class="hot" data-act="holder"><g id="holderG"></g></g>`;
      // lever stand
      s += `${labStandBase(430, 522, 52, 8)}<rect x="451" y="200" width="8" height="324" fill="url(#steel)"/>
            ${labBoss(445, 232, 20, 26)}
            <g class="hot" data-act="lvl:-1"><path d="M470 228 l8 -9 l8 9 z" fill="#f59e0b"/></g><g class="hot" data-act="lvl:1"><path d="M470 262 l8 9 l8 -9 z" fill="#f59e0b"/></g>
            ${lbl(478, 284, 'level', { s: 7.5, c: '#e2e8f0' })}`;
      // kymograph
      s += labKymograph() + lbl(815, 546, 'Kymograph', { s: 9, c: '#cbd5e1' });
      // lever after the drum: its long arm crosses the drum and the writing point sits on the paper
      s += `<g class="hot" data-act="lever"><g id="leverG"></g></g>`;
      // rack: histamine tubes and the unknown
      s += `<g filter="url(#sh)"><rect x="560" y="402" width="124" height="9" fill="#e5e7eb" stroke="#9ca3af"/><rect x="560" y="440" width="124" height="9" fill="#e5e7eb" stroke="#9ca3af"/><rect x="562" y="411" width="4" height="29" fill="#9ca3af"/><rect x="562" y="449" width="4" height="81" fill="url(#steel)"/><rect x="678" y="411" width="4" height="29" fill="#9ca3af"/><rect x="678" y="449" width="4" height="81" fill="url(#steel)"/></g>`;
      s += IB.cfg.tubes.map((t, i) => smallTube(t.k, 578 + i * 26, 330)).join('');
      if (IB.cfg.test) s += `<g class="hot" data-act="test3" filter="url(#sh2)"><rect x="638" y="364" width="28" height="10" rx="2" fill="#1d4ed8"/><path d="M634 378 Q634 372 642 372 L662 372 Q670 372 670 378 L670 436 Q670 440 666 440 L638 440 Q634 440 634 436 Z" fill="url(#glass)" stroke="#e2e8f0" stroke-width="1.4"/><rect x="636" y="396" width="32" height="42" rx="2" fill="#dbeafe" opacity=".8"/><rect x="637" y="380" width="30" height="30" fill="#fff"/>${lbl(652, 390, 'TEST  T', { s: 6.4, w: 800, c: '#1d4ed8' })}${lbl(652, 398, (IB.cfg.test && IB.cfg.test.name) || 'test', { s: 5, w: 600 })}${lbl(652, 405, 'unknown', { s: 5, c: '#b91c1c', w: 700 })}</g>`;
      // syringe on bench
      s += `<rect x="494" y="484" width="4" height="46" fill="url(#steel)"/><rect x="568" y="484" width="4" height="46" fill="url(#steel)"/><g class="hot" data-act="syr" id="syrBench" filter="url(#sh2)">
        <rect x="484" y="472" width="100" height="12" rx="2" fill="url(#glass)" stroke="#f1f5f9" stroke-width="1.4"/>
        ${Array.from({ length: 11 }, (_, i) => `<line x1="${494 + i * 8}" x2="${494 + i * 8}" y1="472" y2="${i % 5 ? 477 : 480}" stroke="#334155" stroke-width=".6"/>`).join('')}
        <rect x="584" y="474" width="16" height="8" fill="#e5e7eb" stroke="#9ca3af"/><rect x="598" y="468" width="5" height="20" rx="1" fill="#9ca3af"/>
        <rect x="470" y="476" width="14" height="4" fill="#9ca3af"/><line x1="452" y1="478" x2="470" y2="478" stroke="#d1d5db" stroke-width="1.2"/>
        ${lbl(530, 498, 'Tuberculin syringe 1 mL', { s: 7.5, c: '#e2e8f0' })}
      </g>`;
      // stopwatch
      // scaled to stand between the rack legs (x 566..678), clear of the syringe plunger (x <= 603)
      s += `<g filter="url(#sh)" transform="translate(606 460) scale(.86) translate(-608 -456)"><rect x="608" y="456" width="74" height="70" rx="10" fill="#1f2937" stroke="#000"/><rect x="615" y="464" width="60" height="24" rx="3" fill="url(#lcd)"/>
        <text id="swatch" x="670" y="482" font-size="15" text-anchor="end" fill="#1f2d14" font-family="DSEG7, JetBrains Mono, monospace">00:00</text>
        <g class="hot" data-act="watch:ss"><rect x="615" y="494" width="28" height="16" rx="3" fill="#16a34a"/>${lbl(629, 505, 'ST/SP', { s: 6.5, c: '#fff' })}</g>
        <g class="hot" data-act="watch:rs"><rect x="647" y="494" width="28" height="16" rx="3" fill="#6b7280"/>${lbl(661, 505, 'RESET', { s: 6.5, c: '#fff' })}</g>
        ${lbl(645, 520, 'stopwatch', { s: 6.5, c: '#9ca3af', w: 500 })}</g>`;
      // petri dish with the ileum piece
      s += `<g class="hot" data-act="dish3" filter="url(#sh2)"><ellipse cx="520" cy="514" rx="30" ry="12" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="1.6"/><ellipse id="dish3Liq" cx="520" cy="515" rx="25" ry="9" fill="#cfeaf5" opacity="0"/><g id="dish3T"></g></g>`;
      s += `<g id="syrHand"></g>`;
      return s;
    }
    function smallTube(k, cx, top) {
      return `<g class="hot" data-act="tube3:${k}">
        <clipPath id="tc3${k}"><path d="M${cx - 8} ${top} L${cx - 8} ${top + 100} Q${cx - 8} ${top + 110} ${cx} ${top + 110} Q${cx + 8} ${top + 110} ${cx + 8} ${top + 100} L${cx + 8} ${top} Z"/></clipPath>
        <g clip-path="url(#tc3${k})"><rect id="t3l${k}" x="${cx - 9}" y="${top + 110}" width="18" height="0" fill="#dbeafe" opacity=".85"/></g>
        <path d="M${cx - 8} ${top} L${cx - 8} ${top + 100} Q${cx - 8} ${top + 110} ${cx} ${top + 110} Q${cx + 8} ${top + 110} ${cx + 8} ${top + 100} L${cx + 8} ${top}" fill="url(#glass)" stroke="url(#glassEdge)" stroke-width="1.6"/>
        <rect x="${cx - 7}" y="${top + 12}" width="14" height="26" fill="#fefce8" stroke="#ca8a04" stroke-width=".5"/>
        <text x="${cx}" y="${top + 22}" font-size="6" text-anchor="middle" font-weight="800" fill="#0f172a">${IB.tdef(k).top}</text><text x="${cx}" y="${top + 29}" font-size="4.4" text-anchor="middle" fill="#334155">${UNITS()}</text><text x="${cx}" y="${top + 35}" font-size="4.4" text-anchor="middle" fill="#334155">${IB.tdef(k).sub}</text>
      </g>`;
    }
    function ibAct(a, arg) {
      const b = S.bath, m = S.mount, k = S.kymo, H = S.heat;
      if (a === 'res') S.sel = { kind: 'res' };
      else if (a === 'atrVial') { S.sel = { kind: 'res' }; say(VIALS() ? `Tray of antagonists: ${VIALS().map(v => `${v.name} ${v.str}`).join(', ')}. Work out the volume that gives the bath concentration you want and add it to the reservoir ${PSS()} (see panel).` : `${BLK()} ${C('blockerStr', '1 mg/mL')}. Work out the volume that gives the bath concentration you want and add it to the reservoir ${PSS()} (see panel).`); }
      else if (a === 'heat') {
        if (arg === 'p') { H.on = !H.on; beep('tick'); say(H.on ? `Circulator on: warm water now flows through the jacket (set ${fx(H.set, 1)} °C).` : 'Circulator off: the bath will cool towards room temperature.', !H.on && m.lowered); }
        else { H.set = clamp(H.set + (arg === 'u' ? 0.5 : -0.5), 25, 42); beep('tick'); say(`Set point ${fx(H.set, 1)} °C${H.set > THI() + 1 ? `: too hot for the ${TIS()}.` : H.set < TLO() ? ': too cool; responses will be small and slow.' : '.'}`, H.set > THI() + 1 || H.set < TLO()); }
        S.sel = { kind: 'heat' };
      }
      else if (a === 'inlet') { b.inlet = !b.inlet; beep('tick'); if (b.inlet && b.drain) say('Both taps open: fluid is running straight through. Close the drain while filling.', true); else say(b.inlet ? `Inlet tap open: ${PSS()} flows through the warming coil into the bath. Close it at the 20 mL mark.` : `Inlet tap closed. Bath holds ${fx(b.L, 1)} mL.`); }
      else if (a === 'drain') { b.drain = !b.drain; beep('tick'); say(b.drain ? 'Drain tap open: emptying the bath.' : `Drain tap closed. Bath holds ${fx(b.L, 1)} mL.`); }
      else if (a === 'air') { S.air = clamp(S.air + arg, 0, 5); beep('tick'); say(S.air === 0 ? 'Aeration off: the tissue will become hypoxic.' : S.air <= 2 ? `Aeration ${S.air}: steady stream of fine bubbles (correct).` : S.air === 3 ? 'Aeration 3: brisk bubbling.' : '⚠ Aeration too vigorous: bubbles buffet the tissue and the record will be noisy.', S.air >= 4); }
      else if (a === 'paper') {
        if (!k.paper && !k.glazed) { k.glazed = true; say('Glazed paper wrapped tightly round the drum and gummed at the joint. Click again to smoke it.'); }
        else if (!k.paper) { k.paper = true; beep('ok'); say('Paper smoked evenly over the kerosene flame while rotating the drum, then replaced on the spindle. Ready to record.'); }
        else say('Smoked paper in place.');
      }
      else if (a === 'speed') { const i = SPEEDS_K.findIndex(s => s.k === k.speed); k.speed = SPEEDS_K[(i + 1) % 3].k; beep('tick'); say(`Drum speed set to ${SPEEDS_K.find(s => s.k === k.speed).label.replace(/\s+/g, ' ')}${k.speed === 'fast' ? ': far too fast; each response would use a whole drum.' : ' (suitable: run the drum only while a dose is acting).'}`, k.speed === 'fast'); }
      else if (a === 'switch') {
        if (!k.speed) { say('Select a drum speed first (speed knob on the kymograph).', true); return; }
        k.run = !k.run; beep(k.run ? 'ok' : 'low'); say(k.run ? 'Drum running.' : 'Drum stopped.');
        if (k.run && !k.paper) say('The drum is running but there is no smoked paper on it: nothing will be recorded.', true);
      }
      else if (a === 'dish3') {
        const G = S.gp;
        if (!G.piece) { say('The dish is empty.', true); return; }
        if (!(G.ties[0] && G.ties[1])) { say('Tie a thread to each end of the piece first (station 2, dish close-up).', true); return; }
        if (m.held || m.hook) { say('The tissue is already out of the dish.'); return; }
        m.held = true; say('Piece lifted by its threads. Tie the <b>lower thread</b> to the hook at the foot of the tissue holder (click the holder).');
      }
      else if (a === 'holder') {
        if (m.held && !m.hook) { m.hook = true; m.held = false; beep('ok'); say('Lower thread tied to the hook of the aerator/tissue holder. Click the holder again to lower it into the bath.'); }
        else if (m.hook && !m.lowered) {
          if (b.L < 15) { say(`Fill the bath to the 20 mL mark first, so the ${TIS()} goes straight into warm ${PSS()}.`, true); return; }
          m.lowered = true; beep('ok'); say(`Holder clamped with the ${TIS()} fully immersed${H.T < 31 ? ' (⚠ the bath is still cold: switch on the circulator)' : ''}. Now tie the upper thread to the short arm of the lever (click the lever).`, H.T < 31);
        } else if (!m.hook) say('This is the L-shaped aerator tube that also holds the tissue at its hook.');
        else say('The tissue holder is clamped in the bath.');
      }
      else if (a === 'lever') {
        if (m.lowered && !m.lever) {
          m.lever = true; m.at = S.t; S.equil.washes = []; beep('ok');
          say(`Upper thread tied to the lever, thread vertical. Load the lever with ${LOAD()} g, level it and let the point touch the paper lightly. Equilibration starts now (30 min, wash every 10 min).`);
        } else if (!m.lowered) say(m.hook ? 'Lower the tissue holder into the bath first.' : 'Isotonic frontal writing lever (magnification ≈ 6×). Mount the tissue first.');
        S.sel = { kind: 'lever' };
      }
      else if (a === 'lvl') { m.level = clamp(m.level + arg, -3, 3); beep('tick'); say(m.level === 0 ? 'Lever horizontal: the writing point traces a true arc.' : `Lever tilted (${m.level > 0 ? 'down' : 'up'} ${Math.abs(m.level)}).`); }
      else if (a === 'syr') {
        if (S.bsyr.held && S.bsyr.vol > 0) say('Inject into the bath, or use the panel to discard the contents.');
        else { S.bsyr.held = !S.bsyr.held; say(S.bsyr.held ? 'Syringe in hand (needle fitted). Click the tube or the test vial to draw from.' : 'Syringe put down.'); }
      }
      else if (a === 'tube3' || a === 'test3') {
        const src = a === 'test3' ? 'test' : arg;
        if (!S.bsyr.held) { say('Pick up the tuberculin syringe first.', true); return; }
        if (S.bsyr.vol > 0) { say('The syringe is already filled. Inject it into the bath or discard it.', true); return; }
        if (src !== 'test' && IB.cfg.tubeVol(src) <= 0) { say(`That tube is empty: make the dilution at station ${IB.cfg.mixStation}.`, true); return; }
        if (src !== 'test' && IB.cfg.tubeMixed && !IB.cfg.tubeMixed(src)) say('That tube has not been mixed: the concentration you draw will be uneven.', true);
        S.sel = { kind: 'draw', src };
        say(`Set the plunger to the volume you want from ${IB.srcName(src)}.`);
      }
      else if (a === 'bath') {
        if (S.bsyr.held && S.bsyr.vol > 0) inject();
        else if (m.held || (m.hook && !m.lowered)) { ibAct('holder'); return; }   // tissue in hand: the bath means "mount it"
        else say(`Bath: ${fx(b.L, 1)} mL ${PSS()} at ${fx(H.T, 1)} °C${b.L > 0 ? '' : ' (empty)'}.`);
      }
      else if (a === 'watch') {
        if (arg === 'ss') { S.watch.run = !S.watch.run; beep('tick'); }
        else { if (S.watch.run) { say('Stop the watch before resetting it.', true); return; } S.watch.t = 0; beep('tick'); }
      }
      renderCtx(); IB.redraw(); refreshChecklist();
    }
    function ibDraw() {
      const v = parseFloat($('inSyr').value);
      if (!(v > 0) || v > 1) { say('A tuberculin syringe holds up to 1.00 mL.', true); return; }
      const vr = Math.round(v * 100) / 100, src = S.sel.src;
      let conc;
      if (src === 'test') conc = IB.cfg.test.conc;
      else {
        if (IB.cfg.tubeVol(src) < vr - 1e-9) { say('Not enough solution in the tube.', true); return; }
        conc = IB.cfg.tubeConc(src) * (IB.cfg.tubeMixed && !IB.cfg.tubeMixed(src) ? 0.6 + Math.random() * 0.8 : 1);
        IB.cfg.tubeTake(src, vr);
      }
      S.bsyr = Object.assign(S.bsyr, { vol: vr, src, conc });
      S.sel = null; beep('tick');
      say(`${vr.toFixed(2)} mL drawn up, air expelled. Click the bath to inject (needle below the surface, away from the tissue).`);
      renderCtx(); IB.redraw();
    }
    function ibDiscard() { S.bsyr.vol = 0; S.bsyr.src = null; say('Syringe emptied into the waste.'); renderCtx(); IB.redraw(); }
    function inject() {
      const b = S.bath, m = S.mount, T = S.tis;
      if (!m.lowered || !m.lever) { say('Mount the tissue and tie it to the lever before giving drugs.', true); return; }
      if (b.L < 15) { say('The bath is not filled: fill to the 20 mL mark before injecting.', true); return; }
      const sy = S.bsyr, labelC = sy.src === 'test' ? null : IB.cfg.tubeLabel(sy.src);
      const prev = S.recs[S.recs.length - 1];
      const delivered = Math.max(0.001, sy.vol + gauss() * 0.002);          // tuberculin syringe: dead-space / reading error
      const r = { n: S.recs.length + 1, src: sy.src, vol: sy.vol, labelC, doseLabel: labelC === null ? null : +(sy.vol * labelC).toFixed(4), doseTrue: delivered * sy.conc, injT: S.t, x0: S.kymo.x, base: T.hp, peak: 0, washes: 0, flags: [], sd: '', sh: '' };
      if (S.open) { if (!S.open.washT) r.flags.push('previous dose not washed'); closeResponse(); }
      if (prev) {
        if (S.washesSince < 2) r.flags.push(`washed ×${S.washesSince}`);
        const iv = S.t - prev.injT;
        if (iv < 150) r.flags.push(`cycle ${fmtMS(iv)}`);
        else if (iv > 330) r.flags.push(`gap ${fmtMS(iv)}`);
      }
      if (!S.equil.done) r.flags.push('not equilibrated');
      { const ba = bathAtr(), te = tisAtr(), dr = shiftOf(te) / shiftOf(ba); if (dr < 0.85 || dr > 1.15) r.flags.push(ba > te ? 'antagonist not equilibrated' : 'antagonist still washing out'); }
      if (!S.kymo.run) r.flags.push('drum stopped');
      if (S.heat.T < 31 || S.heat.T > 38.5) r.flags.push(`${fx(S.heat.T, 1)} °C`);
      T.noise = 1 + gauss() * 0.025;
      b.ag += r.doseTrue; b.agSrc = sy.src; S.washesSince = 0; S._drainNoted = false;
      S.recs.push(r); S.open = r; S.marks.push({ x: S.kymo.x, n: r.n });
      S.bsyr.vol = 0; S.bsyr.src = null; beep('click');
      say(`Injected ${r.vol.toFixed(2)} mL of ${IB.srcName(r.src)}. <b>Start the stopwatch</b>: 30 s contact${S.kymo.run ? '' : ' (start the drum to record!)'}, then drain and wash twice.`);
      if (IB.cfg.onInject) IB.cfg.onInject(r);      // the module may label the dose (Latin square) and add its own flags
      renderNotebook();
    }
    function ibResFill() {
      const r = S.res, roomV = 1000 - r.vol, avail = IB.cfg.tyrode.left();
      if (roomV <= 1) { say('The reservoir is full.'); return; }
      if (avail <= 0) { say(`The ${PSS()} bottle is empty.`, true); return; }
      const q = Math.min(roomV, avail); r.vol += q; IB.cfg.tyrode.take(q); beep('low');
      say(`Poured ${fx(q, 0)} mL of ${PSS()} into the reservoir.`); renderCtx(); IB.redraw(); refreshChecklist();
    }
    function ibResDrain() { S.res = { vol: 0, atr: 0 }; S.blkKind = null; say('Reservoir emptied and rinsed.'); renderCtx(); IB.redraw(); }
    // add the antagonist to the reservoir: the whole bath is then washed through with it
    function ibResBlk(i) {
      const r = S.res, vials = VIALS();
      const vial = vials ? vials[i || 0] : null;
      const v = parseFloat(($(vials ? 'inBlk' + (i || 0) : 'inBlk') || {}).value);
      const name = vial ? vial.name : BLK();
      if (!(v > 0)) { say('Enter the volume of the antagonist solution to add.', true); return; }
      if (r.vol <= 0) { say(`Fill the reservoir with ${PSS()} first.`, true); return; }
      if (vial && r.atr > 0 && S.blkKind && S.blkKind !== vial.key) {
        say(`⚠ The reservoir still holds ${S.blkKind}. Empty it, refill with fresh ${PSS()} and wash the bath through before you put a different antagonist in.`, true);
      }
      const stock = vial ? vial.stock : C('blockerStock', 1);        // µg/mL in the bottle
      r.atr += v * stock; r.vol += v; if (vial) S.blkKind = vial.key;
      beep('low');
      say(`${fx(v, 2)} mL of ${name} added and stirred in: the reservoir is now ${BLKF(r.atr / r.vol)}. Drain the bath and wash it through with this solution, then leave the tissue in it for the full equilibration.`);
      renderCtx(); IB.redraw(); refreshChecklist();
    }
    function dyn3(dtR) {
      const b = S.bath, m = S.mount, T = S.tis, k = S.kymo, r = S.res, H = S.heat;
      if (!$('bathLiq')) return;
      const y = levelY(b.L);
      ['bathLiq', 'bathTint'].forEach(id => { $(id).setAttribute('y', y); $(id).setAttribute('height', BBOT + 6 - y); });
      $('menisc').setAttribute('cy', y); $('menisc').setAttribute('opacity', b.L > 0.2 ? .9 : 0);
      const rh = r.vol * 0.148; $('resLiq').setAttribute('y', 212 - rh); $('resLiq').setAttribute('height', rh);
      $('resLabel').innerHTML = r.vol > 0 ? `<rect x="72" y="84" width="72" height="28" fill="#fff" opacity=".93" stroke="#94a3b8"/>${lbl(108, 96, PSS(), { s: 8, w: 800 })}${lbl(108, 106, r.atr > 0 ? `+ ${BLK()} ${fx(r.atr / r.vol, 2)} µg/mL` : 'plain', { s: 5.6, c: r.atr > 0 ? '#b45309' : '#475569' })}` : '';
      // jacket / circulator
      $('jacW').setAttribute('opacity', clamp((H.T - 22) / 15, 0.1, 1) * 0.8);
      $('thAct').textContent = fx(H.T, 1); $('thSet').textContent = fx(H.set, 1);
      $('thRocker').setAttribute('y', H.on ? 455 : 465); $('thRocker').setAttribute('fill', H.on ? '#16a34a' : '#b91c1c');
      $('thLed').setAttribute('fill', H.on && H.T < H.set - 0.2 ? '#ef4444' : '#3f0d0d');
      $('inletKey').setAttribute('transform', `rotate(${b.inlet ? 90 : 0} 272 436)`);
      $('drainKey').setAttribute('transform', `rotate(${b.drain ? 90 : 0} ${BX + 40} 484)`);
      const w = $('wasteLiq'); S._waste = (S._waste || 0) + (b.drain && b.L > 0 ? dtR * 4.5 : 0); if (S._waste > 120) S._waste = 120; const wh = Math.min(26, S._waste * 0.25); w.setAttribute('y', 528 - wh); w.setAttribute('height', wh);
      $('airNeedle').setAttribute('x2', 278 + Math.cos((-150 + S.air * 24) * Math.PI / 180) * 10);
      $('airNeedle').setAttribute('y2', 178 + Math.sin((-150 + S.air * 24) * Math.PI / 180) * 10);
      $('airTxt').textContent = S.air ? `RATE ${S.air}` : 'OFF';
      // holder + tissue
      const hy = m.lowered ? 0 : -150, hx = 352;
      $('holderG').innerHTML = `${labTube(`M352 206 Q356 ${216 + hy / 2} ${hx} ${226 + hy}`, 4, { fill: '#bbf7d0' })}<g transform="translate(0 ${hy})"><path d="M${hx} 226 L${hx} 424 Q${hx} 432 ${hx + 8} 432 L${HOOK[0] - 2} 432" fill="none" stroke="#e2e8f0" stroke-width="5.5" stroke-linecap="round" opacity=".9"/><path d="M${hx} 226 L${hx} 424 Q${hx} 432 ${hx + 8} 432 L${HOOK[0] - 2} 432" fill="none" stroke="#94a3b8" stroke-width="1"/><path d="M${HOOK[0]} 432 q4 -1 3 -6" fill="none" stroke="#e5e7eb" stroke-width="2"/></g>
        ${!m.lowered ? `<rect x="${hx - 14}" y="${226 + hy}" width="44" height="210" fill="#fff" opacity="0"/>` : ''}`;
      const hp = m.lever ? T.hp : 0, base = m.level * 5;
      const dy = clamp(-hp * DMM + base, -LONG * 0.9, LONG * 0.9);
      const phi = Math.asin(dy / LONG);
      const penX = PIV[0] + LONG * Math.cos(phi) - (m.contact === 0 ? 10 : 0), penY = PIV[1] + LONG * Math.sin(phi);
      const shX = PIV[0] - SHORT * Math.cos(phi), shY = PIV[1] - SHORT * Math.sin(phi);
      let lv = `<line x1="${shX}" y1="${shY}" x2="${penX}" y2="${penY}" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/><line x1="${shX}" y1="${shY - 1}" x2="${penX}" y2="${penY - 1}" stroke="#fff" stroke-width="1" opacity=".6"/>`;
      lv += `<circle cx="${PIV[0]}" cy="${PIV[1]}" r="7" fill="url(#brass)" stroke="#78350f"/><circle cx="${PIV[0]}" cy="${PIV[1]}" r="2" fill="#111827"/>`;
      lv += `<circle cx="${penX}" cy="${penY}" r="4.5" fill="#fbbf24" opacity=".28"/><path d="M${penX - 1} ${penY - 2} l${m.contact ? 9 : 7} 2 l${m.contact ? -9 : -7} 2 z" fill="#fbbf24"/>`;
      if (m.load) { const lx = PIV[0] + 30 * Math.cos(phi), ly = PIV[1] + 30 * Math.sin(phi); lv += `<rect x="${lx - 6}" y="${ly + 2}" width="12" height="${{ 0.25: 5, 0.5: 7, 1: 10, 2: 14 }[m.load]}" rx="2" fill="url(#brass)"/><text x="${lx}" y="${ly + 26}" font-size="7" text-anchor="middle" fill="#fde68a">${m.load} g</text>`; }
      $('leverG').innerHTML = lv + `<rect x="${PIV[0] - SHORT - 8}" y="${PIV[1] - 16}" width="${700 - (PIV[0] - SHORT - 8)}" height="32" fill="#fff" opacity="0"/>`;
      let tg = '';
      const L0 = 92, shorten = m.lever ? Math.max(0, hp) * 0.22 : 0;
      if (m.hook) {
        const tb = m.lowered ? HOOK[1] - 6 : HOOK[1] - 156, tt = tb - (L0 - shorten), wv = 7.5 + shorten * 0.06, cx = HOOK[0];
        const pic = window.DB && DB.cfg && DB.organPic && DB.organPic();
        // the module's own photograph of the organ, upright, or the drawing
        tg += pic ? DB.organImg(cx, (tt + tb + 1) / 2, tb - tt - 7, 90, wv * 3) : tisArt(cx, tt + 4, tb - 3, wv);
        tg += `<path d="M${cx - wv} ${tb - 6} L${cx + wv} ${tb - 6} M${cx - wv} ${tt + 7} L${cx + wv} ${tt + 7}" stroke="#fafaf9" stroke-width="1.8"/><line x1="${cx}" y1="${tb - 4}" x2="${cx}" y2="${tb + 6}" stroke="#fafaf9" stroke-width="1"/>`;
        tg += m.lever ? `<line x1="${cx}" y1="${tt + 4}" x2="${shX}" y2="${shY}" stroke="#fafaf9" stroke-width="1"/>` : `<path d="M${cx} ${tt + 4} q-8 -20 6 -40" fill="none" stroke="#fafaf9" stroke-width="1"/>`;
      } else if (m.held) tg += tag(480, 200, `${TIS()} held by its threads`, '#7c2d12');
      $('tissueG').innerHTML = tg;
      IB.cfg.tubes.forEach(t2 => { const k2 = t2.k, e = $('t3l' + k2); if (e) { const hh = Math.min(110, IB.cfg.tubeVol(k2) * (IB.cfg.tubePx || 7.3)); e.setAttribute('y', 440 - hh); e.setAttribute('height', hh); } });
      $('dish3Liq').setAttribute('opacity', .7);
      $('dish3T').innerHTML = S.gp.piece && !m.held && !m.hook ? (window.DB && DB.cfg && DB.organPic && DB.organPic()) ? DB.organImg(520, 514, 32, 0) : `<path d="M506 514 L534 514" stroke="#efc3b4" stroke-width="7" stroke-linecap="round"/>` : '';
      const bub = $('bub');
      if (bub) {
        const n = S.air === 0 || !m.lowered ? 0 : Math.min(14, S.air * 3);
        let bs = '';
        BUB.forEach((p, i) => { if (i >= n) return; p.y -= p.v * (0.6 + S.air * 0.35) * dtR; const xx = 356 + Math.sin(p.y / 7 + p.ph) * (S.air >= 4 ? 6 : 2.5); if (p.y < y + 3) { LabMicro.pop(xx, y); p.y = HOOK[1] + 2; return; } bs += LabMicro.bubble(xx, p.y, p.r * (S.air >= 4 ? 1.5 : 1) * (1 + 0.4 * (HOOK[1] - p.y) / Math.max(20, HOOK[1] - y))); });
        bub.innerHTML = bs;
      }
      $('paperBg').setAttribute('fill', k.paper ? 'url(#smokedDrum)' : '#f5f5f4'); $('paperBg').setAttribute('opacity', k.paper || k.glazed ? 1 : 0);
      $('paperSmoke').setAttribute('opacity', k.paper ? 1 : 0);
      const sp = SPEEDS_K.findIndex(s => s.k === k.speed);
      labKymoPanel(sp, !!k.run, SPEEDS_K.map(s => s.mm.toFixed(2) + ' mm/s'));
      labDrumTick(!!(k.run && k.speed), !!(k.run && !k.speed), k.x * DMM * 2.2);
      labFlowTick('flowIn', b.inlet && r.vol > 0, dtR);
      labFlowTick('flowOut', b.drain && b.L > 0, dtR, 80);
      labFlowTick('flowAir', S.air > 0, dtR, 24 + S.air * 14);
      LabMicro.tick(dtR, { surface: { after: 'bub', x0: BX, x1: BX + BW, y, wet: b.L > 0.2, air: m.lowered ? S.air : 0 }, reservoir: { id: 'resLiq', on: b.inlet && r.vol > 0 }, waste: { id: 'wasteLiq', on: b.drain && b.L > 0 }, needle: { id: 'airNeedle', rate: S.air }, jacket: { id: 'jacW', on: !!(S.heat && S.heat.on) }, lamp: { id: 'thLed', on: LabMicro.warming(S.heat) } });
      labFlowTick('flowJ1', H.on, dtR, 34);
      labFlowTick('flowJ2', H.on, dtR, 34);
      const baseY = PIV[1] + base;
      if (k.paper) {
        const pts = []; const X0 = PENX - 2, arcIn = h => LONG * (1 - Math.cos(Math.asin(clamp(base - h * DMM, -LONG * 0.9, LONG * 0.9) / LONG)));
        for (let i = S.trace.length - 1; i >= 0; i--) { const [x, h] = S.trace[i]; const X = X0 - arcIn(h) - (k.x - x) * DMM * 2.2; pts.push(`${X.toFixed(1)},${(baseY - h * DMM).toFixed(1)}`); if (X < 700) break; }
        $('drumTrace').setAttribute('points', pts.join(' '));
        $('drumMarks').innerHTML = S.marks.filter(mk => (k.x - mk.x) * DMM * 2.2 < 180).map(mk => { const X = X0 - (k.x - mk.x) * DMM * 2.2; return `<line x1="${X}" x2="${X}" y1="${baseY + 8}" y2="${baseY + 18}" stroke="#e5e5e5"/><text x="${X}" y="${baseY + 30}" font-size="10" fill="#e5e5e5" text-anchor="middle" font-family="JetBrains Mono">${mk.n}</text>`; }).join('');
      } else { $('drumTrace').setAttribute('points', ''); $('drumMarks').innerHTML = ''; }
      $('syrBench').setAttribute('opacity', S.bsyr.held ? .25 : 1);
      const sc = S.bsyr.src === 'test' ? '#93c5fd' : '#c4b5fd';
      $('syrHand').innerHTML = S.bsyr.held ? `<g filter="url(#sh2)" transform="translate(470 150)"><rect x="0" y="0" width="14" height="96" rx="2" fill="url(#glass)" stroke="#64748b"/>${Array.from({ length: 11 }, (_, i) => `<line x1="0" x2="${i % 5 ? 5 : 8}" y1="${90 - i * 8}" y2="${90 - i * 8}" stroke="#334155" stroke-width=".7"/>`).join('')}<rect x="2" y="${90 - S.bsyr.vol * 80}" width="10" height="${S.bsyr.vol * 80}" fill="${sc}" opacity=".8"/><rect x="4" y="-44" width="6" height="${44 + 90 - S.bsyr.vol * 80}" fill="#e5e7eb" opacity=".9"/><rect x="-4" y="-48" width="22" height="5" rx="2" fill="#9ca3af"/><line x1="7" y1="96" x2="7" y2="122" stroke="#d1d5db" stroke-width="1.4"/>${tag(7, 140, S.bsyr.vol > 0 ? S.bsyr.vol.toFixed(2) + ' mL' + (S.bsyr.src === 'test' ? ' test' : '') : 'empty', '#4c1d95')}</g>` : '';
      $('swatch').textContent = fmtMS(S.watch.t);
      $('swatch').setAttribute('fill', S.watch.t >= 30 && S.open && !S.open.washT ? '#7f1d1d' : '#1f2d14');
    }
    function drawStrip() {
      const box = $('kymoStrip'); if (!box || S.station !== IB.cfg.station || RULER_DRAG) return;
      const PX = 2.5, base = 255, H = 300, pad = 40;
      const xmax = Math.max(S.kymo.x, 10);
      const W = Math.max(box.clientWidth || 700, xmax * PX + pad * 2);
      const keep = box.scrollLeft, atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 30;
      const pts = S.trace.map(([x, h]) => `${(pad + x * PX).toFixed(1)},${(base - h * PX).toFixed(1)}`).join(' ');
      const marks = S.marks.map(mk => `<line x1="${pad + mk.x * PX}" x2="${pad + mk.x * PX}" y1="${base + 6}" y2="${base + 16}" stroke="#d4d4d4"/><text x="${pad + mk.x * PX}" y="${base + 29}" font-size="11" text-anchor="middle" fill="#e5e5e5" font-family="JetBrains Mono">${mk.n}</text>`).join('');
      if (RULER_X === null) RULER_X = pad + 20;
      const rx = RULER_X;
      let ticks = '';
      for (let mm = 0; mm <= 100; mm++) { const yy = base - mm * PX; const L = mm % 10 === 0 ? 14 : mm % 5 === 0 ? 9 : 5; ticks += `<line x1="${rx}" x2="${rx + L}" y1="${yy}" y2="${yy}" stroke="#111" stroke-width="${mm % 10 ? .6 : 1}"/>`; if (mm % 10 === 0) ticks += `<text x="${rx + 17}" y="${yy + 3}" font-size="8.5" fill="#111" font-family="JetBrains Mono">${mm}</text>`; }
      box.innerHTML = `<svg id="stripSvg" width="${W}" height="${H}" style="display:block;touch-action:none">
        <rect width="${W}" height="${H}" fill="#151515"/><rect width="${W}" height="${H}" filter="url(#smokeF)"/>
        <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#fff" stroke-opacity=".06" stroke-dasharray="2 6"/>
        <polyline points="${pts}" fill="none" stroke="#f1f5f9" stroke-width="1.3" stroke-linejoin="round"/>${marks}
        <g id="ruler" style="cursor:ew-resize"><rect x="${rx - 2}" y="${base - 100 * PX - 8}" width="34" height="${100 * PX + 16}" rx="2" fill="#f5f0dc" opacity=".93" stroke="#a8a29e"/>${ticks}<text x="${rx + 16}" y="${base + 20}" font-size="7.5" text-anchor="middle" fill="#a8a29e">mm</text></g>
        <text x="${W - 10}" y="${H - 8}" text-anchor="end" font-size="9" fill="#737373">paper ${fx(S.kymo.x, 0)} mm used • ruler zero = lever rest line • numbers = dose no. in your notebook</text>
      </svg>`;
      box.scrollLeft = atEnd ? box.scrollWidth : keep;
      const rul = $('ruler');
      let drag = null;
      rul.addEventListener('pointerdown', e => { RULER_DRAG = true; drag = { x0: e.clientX, r0: RULER_X }; rul.setPointerCapture(e.pointerId); e.preventDefault(); });
      rul.addEventListener('pointermove', e => { if (!drag) return; RULER_X = clamp(drag.r0 + (e.clientX - drag.x0), 4, W - 40); rul.setAttribute('transform', `translate(${RULER_X - rx} 0)`); });
      rul.addEventListener('pointerup', () => { drag = null; RULER_DRAG = false; drawStrip(); });
      if ($('stripInfo')) $('stripInfo').textContent = `${S.recs.length} response${S.recs.length === 1 ? '' : 's'} recorded`;
    }
    function ibPlMove(v, fromText) {
      v = clamp(parseFloat(v) || 0, 0, 1); S.bsyr.drawVol = v;
      if (!fromText && $('inSyr')) $('inSyr').value = v.toFixed(2);
      if ($('plRange') && fromText) $('plRange').value = v;
      if ($('plFill')) { $('plFill').setAttribute('width', v * 250); $('plRod').setAttribute('x', 20 + v * 250); }
    }
    function liveCtx() {
      const L = $('live'); if (!L) return;
      const b = S.bath, m = S.mount, T = S.tis, H = S.heat;
      const eqT = m.at === null ? null : S.t - m.at;
      const last = S.recs[S.recs.length - 1];
      const lines = [
        `Bath <b>${fx(b.L, 1)} mL</b> • <b style="color:${H.T >= 31.5 && H.T <= 37.5 ? '#047857' : '#b45309'}">${fx(H.T, 1)} °C</b>${b.inlet ? ' ▲ filling' : ''}${b.drain ? ' ▼ draining' : ''}`,
        m.at !== null ? `Equilibration ${fmtMS(Math.min(eqT, 5999))} / 30:00 • washes ${S.equil.washes.length}` : '',
        S.open ? `Dose #${S.open.n}: ${S.open.washT ? 'washing (' + (S.open.washes || 0) + ')' : 'contact ' + fmtMS(S.t - S.open.injT)}` : last ? `Since dose #${last.n}: ${fmtMS(S.t - last.injT)} • washes ${S.washesSince}` : '',
        T.viab < 0.8 && m.lowered ? `<span style="color:#b91c1c">Tissue condition poor (${Math.round(T.viab * 100)}%)</span>` : ''
      ].filter(Boolean);
      L.innerHTML = `<div class="mono" style="font-size:11px;color:#334155;line-height:1.6">${lines.join('<br>')}</div>`;
    }
    function equilDone() {
      const m = S.mount; if (S.equil.done) return true;
      if (m.at === null) return false;
      const el = S.t - m.at, w = S.equil.washes.filter(t => t > m.at + 300);
      if (el >= 1800 && w.length >= 3 && S.bath.L >= 18) { S.equil.done = true; say('Equilibration complete: the baseline is steady. Start the standard doses (30 s contact, wash twice, 3-min cycle).'); beep('done'); }
      return S.equil.done;
    }
    const FAULT_RX = /washed|cycle|not equil|not washed|contact|°C|drum/;
    IB.FAULT_RX = FAULT_RX; IB.closeResponse = closeResponse;
    IB.recValid = r => r.closed && !r.flags.some(f => FAULT_RX.test(f));
    let BUB = [];
    function initBubbles() { BUB = Array.from({ length: 14 }, () => ({ y: HOOK[1] - Math.random() * 160, r: 1 + Math.random() * 2.2, v: 25 + Math.random() * 30, ph: Math.random() * 6 })); }
    IB.scene = () => sceneBath();
    IB.act = (a, arg) => ibAct(a, arg);
    IB.dyn = dtR => { if (S.station === IB.cfg.station) dyn3(dtR || 0); };
    IB.onStation = () => { const on = S.station === IB.cfg.station; const sb = $('stripBox'); if (sb) sb.style.display = on ? '' : 'none'; if (on) { initBubbles(); dyn3(0); drawStrip(); } };
    IB.strip = () => drawStrip();
    IB.equilDone = () => equilDone();
    IB.bathConc = () => bathHist();
    IB.bathBlocker = () => bathAtr();      // the antagonist now in the bath, µg/mL
    IB.frame = function (dt, dtR) {
      fluids(dtR);
      const steps = Math.max(1, Math.ceil(dt / 0.5)), d = dt / steps;
      for (let i = 0; i < steps; i++) {
        S.t += d;
        stepTissue(d);
        if (S.watch.run) S.watch.t += d;
        const h = penHeight();
        if (S.kymo.run) S.kymo.x += SPEEDS_K.find(s => s.k === S.kymo.speed).mm * d;
        writeTrace(h);
        trackResponse(h);
      }
      if (S.station === IB.cfg.station) dyn3(dtR);
      IB._n = (IB._n || 0) + 1;
      if (IB._n % 12 === 0 && S.station === IB.cfg.station) liveCtx();
      if (IB._n % 30 === 0 && S.kymo.run) drawStrip();
    };
    // the context panel for the bath station: returns its HTML; call IB.afterCtx() once it is in the page
    IB.ctx = function () {
      const sel = S.sel; let h = '';
        if (sel && sel.kind === 'draw') {
          h = `<b>Draw from ${IB.srcName(sel.src)}</b><div class="row" style="flex-direction:column;align-items:stretch">
            <svg viewBox="0 0 300 40" style="width:100%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px"><rect x="20" y="12" width="250" height="16" fill="#fff" stroke="#64748b"/>${Array.from({ length: 101 }, (_, i) => `<line x1="${20 + i * 2.5}" x2="${20 + i * 2.5}" y1="12" y2="${i % 10 ? (i % 5 ? 16 : 19) : 22}" stroke="#334155" stroke-width="${i % 10 ? .4 : .8}"/>${i % 10 === 0 ? `<text x="${20 + i * 2.5}" y="37" font-size="6.5" text-anchor="middle" fill="#334155">${(i / 100).toFixed(1)}</text>` : ''}`).join('')}<rect id="plFill" x="20" y="13" width="0" height="14" fill="#c4b5fd" opacity=".7"/><rect id="plRod" x="20" y="10" width="4" height="20" fill="#1f2937"/></svg>
            <input id="plRange" type="range" min="0" max="1" step="0.01" value="${S.bsyr.drawVol}" class="xb-pl" oninput="ibPlMove(this.value)">
            </div><div class="row">Plunger at <input id="inSyr" class="xb-in" value="${S.bsyr.drawVol.toFixed(2)}" oninput="ibPlMove(this.value,1)"> mL <button class="xb-btn" onclick="ibDraw()">Draw up</button><button class="xb-btn sec" onclick="S.sel=null;renderCtx()">Cancel</button></div>`;
        } else if (sel && sel.kind === 'res') {
          const r = S.res;
          h = `<b>Reservoir</b>: ${fx(r.vol, 0)} mL ${r.vol ? (r.atr ? `${PSS()} + ${BLK()} ${BLKF(r.atr / r.vol)}` : `plain ${PSS()}`) : ''}
            <div class="row"><button class="xb-btn" onclick="ibResFill()">Fill from the ${PSS()} bottle</button><button class="xb-btn sec" onclick="ibResDrain()">Empty reservoir</button></div>
            <p style="color:#64748b;margin:6px 0 0">${PSS()} left in the bottle: ${fx(IB.cfg.tyrode.left(), 0)} mL</p>`
            + (VIALS() ? `<div style="margin-top:8px;border-top:1px solid #e2e8f0;padding-top:8px"><b>Antagonist tray</b>${VIALS().map((v, i) => `<div class="row">Add <input id="inBlk${i}" class="xb-in" style="width:62px" value="0"> mL of <b>${v.name}</b> ${v.str} <button class="xb-btn" onclick="ibResBlk(${i})">Add</button></div>`).join('')}</div>
              <p style="color:#64748b;margin:4px 0 0">Work out each volume yourself: the reservoir holds ${fx(r.vol, 0)} mL, and the bath is washed through with it. Empty and refill the reservoir before you change to a different antagonist.</p>`
              : C('blockerVial', false) ? `<div class="row" style="margin-top:8px;border-top:1px solid #e2e8f0;padding-top:8px">Add <input id="inBlk" class="xb-in" style="width:70px" value="0"> mL of ${BLK()} ${C('blockerStr', '1 µg/mL')} <button class="xb-btn" onclick="ibResBlk()">Add to the reservoir</button></div>
              <p style="color:#64748b;margin:4px 0 0">Work out the volume yourself: the reservoir holds ${fx(r.vol, 0)} mL, and the bath is washed through with it.</p>` : '');
        } else if (sel && sel.kind === 'heat') {
          const H = S.heat;
          h = `<b>Thermostatic circulator</b><div class="row">Power <button class="xb-btn ${H.on ? '' : 'sec'}" onclick="ibAct('heat','p')">${H.on ? 'ON' : 'OFF'}</button> Set <button class="xb-btn sec" onclick="ibAct('heat','d')">−</button><span class="mono" style="font-weight:700">${fx(H.set, 1)} °C</span><button class="xb-btn sec" onclick="ibAct('heat','u')">+</button></div><p style="color:#64748b;margin-top:6px">Bath now ${fx(H.T, 1)} °C. ${IB.cfg.tempNote || `Keep the bath between ${TLO()} and ${THI()} °C.`}</p>`;
        } else if (sel && sel.kind === 'lever') {
          const m = S.mount;
          h = `<b>Isotonic frontal writing lever</b>
            <div class="row">Load ${LOADS.map(l => `<button class="xb-btn ${m.load === l ? '' : 'sec'}" onclick="S.mount.load=${l};say('Load set to ${l} g.');renderCtx();IB.redraw();refreshChecklist()">${l} g</button>`).join('')}</div>
            <div class="row">Level <button class="xb-btn sec" onclick="ibAct('lvl',-1)">▲</button><button class="xb-btn sec" onclick="ibAct('lvl',1)">▼</button> <span class="mono">${m.level === 0 ? 'horizontal ✓' : (m.level > 0 ? 'tilted down ' : 'tilted up ') + Math.abs(m.level)}</span></div>
            <div class="row">Writing point <select class="xb-in" style="width:auto" onchange="S.mount.contact=+this.value;say('Writing point: '+IB.CONTACTS[this.value]+'.');IB.redraw();refreshChecklist()">${CONTACTS.map((c2, i) => `<option value="${i}" ${m.contact === i ? 'selected' : ''}>${c2}</option>`).join('')}</select></div>`;
        } else if (S.bsyr.held && S.bsyr.vol > 0) h = `<b>Syringe: ${S.bsyr.vol.toFixed(2)} mL</b> of ${IB.srcName(S.bsyr.src)}<p style="color:#64748b">Click the bath to inject.</p><div class="row"><button class="xb-btn sec" onclick="ibDiscard()">Discard contents</button></div>`;
        else h = `<p style="color:#64748b">Click any part of the apparatus to use it: circulator, taps, reservoir, air pump +/−, drum (paper), speed knob, power switch, lever, holder, syringe, tubes, stopwatch.</p><div class="row"><button class="xb-btn sec" onclick="S.sel={kind:'heat'};renderCtx()">Circulator</button><button class="xb-btn sec" onclick="S.sel={kind:'lever'};renderCtx()">Lever settings</button><button class="xb-btn sec" onclick="S.sel={kind:'res'};renderCtx()">Reservoir</button></div>`;
        h += `<div id="live" style="margin-top:8px;padding-top:8px;border-top:1px dashed #e2e8f0"></div>`;
      return h;
    };
    IB.afterCtx = () => { if (S.station !== IB.cfg.station) return; liveCtx(); if (S.sel && S.sel.kind === 'draw') ibPlMove(S.bsyr.drawVol); };
    // checklist steps for setting up the bath (group name, station from cfg)
    IB.steps = () => [
      { g: 'Assembly', st: IB.cfg.station, t: () => `Fill the reservoir with ${PSS()}`, done: () => S.res.vol > 0 || S.mount.lowered, how: () => `Click the reservoir and fill it from the ${PSS()} bottle.`, tg: () => ['res'] },
      { g: 'Assembly', st: IB.cfg.station, t: () => `Warm the jacket to ${TLO()}–${THI()} °C`, done: () => S.heat.on && S.heat.set >= TLO() && S.heat.set <= THI() && Math.abs(S.heat.T - S.heat.set) < 0.6, how: () => `Switch on the thermostatic circulator and set it between ${TLO()} and ${THI()} °C. Wait until the bath reading reaches the set point.`, tg: () => S.heat.on ? ['heat:u', 'heat:d'] : ['heat:p'] },
      { g: 'Assembly', st: IB.cfg.station, t: 'Fill the bath to 20 mL', done: () => S.bath.L >= 18.5 || S.mount.lowered, how: 'Open the inlet tap (drain closed) and close it when the meniscus reaches the 20 mL mark.', tg: () => ['inlet'] },
      { g: 'Assembly', st: IB.cfg.station, t: 'Aerate gently (rate 1–2)', done: () => S.air >= 1 && S.air <= 2, how: 'Use + on the air pump until a steady stream of fine bubbles rises from the holder.', tg: () => ['air:1', 'air:-1'] },
      { g: 'Assembly', st: IB.cfg.station, t: 'Smoked paper, slow drum speed', done: () => S.kymo.paper && (S.kymo.speed === 'slow' || S.kymo.speed === 'med'), how: 'Click the drum twice (wrap glazed paper, then smoke it). Turn the kymograph speed knob to SLOW (or MED).', tg: () => [S.kymo.paper ? 'speed' : 'paper'] },
      { g: 'Assembly', st: IB.cfg.station, t: () => `${TIS().charAt(0).toUpperCase() + TIS().slice(1)} tied to holder & immersed`, done: () => S.mount.lowered, how: 'Pick the piece from the dish, tie its lower thread to the hook of the holder, then lower the holder into the bath.', tg: () => [S.mount.held || S.mount.hook ? 'holder' : 'dish3'] },
      { g: 'Assembly', st: IB.cfg.station, t: 'Upper thread tied to the lever', done: () => S.mount.lever, how: 'Click the lever to tie the upper thread to its short arm, keeping the thread vertical.', tg: () => ['lever'] },
      { g: 'Assembly', st: IB.cfg.station, t: () => `${LOAD()} g load, lever level, light contact`, done: () => S.mount.load === LOAD() && S.mount.level === 0 && S.mount.contact === 1, how: () => `Open the lever settings: load ${LOAD()} g, adjust the screw (▲▼) until the lever is horizontal, and set the writing point to a light touch.`, tg: () => ['lever', 'lvl:-1', 'lvl:1'] },
      { g: 'Assembly', st: IB.cfg.station, t: 'Equilibrate 30 min, wash every 10 min', done: () => equilDone(), how: () => `Let the ${TIS()} settle for 30 min at temperature. Every 10 min drain the bath and refill it to 20 mL (one wash). Use the time-speed buttons to wait.`, tg: () => ['drain', 'inlet'] }
    ];
    IB.doseTg = () => S.open ? (S.open.washT ? ['inlet', 'drain'] : ['watch:ss', 'drain']) : S.bsyr.held && S.bsyr.vol > 0 ? ['bath'] : S.bsyr.held ? IB.cfg.tubes.map(t => 'tube3:' + t.k) : [S.kymo.run ? 'syr' : 'switch', 'syr'];
    Object.assign(window, { ibAct, ibPlMove, ibDraw, ibDiscard, ibResFill, ibResDrain, ibResBlk });
})();
