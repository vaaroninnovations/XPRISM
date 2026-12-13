// Perfused frog heart + Starling heart lever + kymograph engine.
// Needs lab-core.js (and lab-micro.js for the bubbles and drops). A module calls
// HEART.init(cfg); see Exp 51 for cfg. Unlike the organ bath, the preparation is
// never quiet: the heart beats all the time, so the record is a train of beats whose
// height is the force of contraction and whose spacing is the rate.
    const HEART = {
      cfg: null, phase: 'idle', phaseT: 0, x: 0, trace: [[0, 0]], marks: [], responses: [], mods: [],
      f0: 24, r0: 42, fMul: 1, rMul: 1, fTar: 1, rTar: 1, bp: 0, lastBeat: 0, beatFlash: 0,
      restLeft: 0, mod: 'none', drug: null, sens: 1, washAnim: 0, syrAnim: 0, autoWash: true, pending: null, waitKind: null,

      init(cfg) {
        this.cfg = cfg;
        const wc = $('waitCard'); if (wc) { wc.style.left = '12px'; wc.style.right = 'auto'; }
        this.drug = cfg.drugs[0].k;
        this.reset();
        this.buildScene();
        this.renderPanel();
      },
      reset() {
        cancelWait();
        Object.assign(this, {
          phase: 'idle', phaseT: 0, x: 0, trace: [[0, 0]], marks: [], responses: [], mods: [],
          fMul: 1, rMul: 1, fTar: 1, rTar: 1, bp: 0, restLeft: 0, mod: 'none', pending: null, waitKind: null
        });
        // every preparation differs a little in its basal force and rate
        this.sens = 0.93 + Math.random() * 0.14;
        this.f0 = this.cfg.basalForce * this.sens;
        this.r0 = this.cfg.basalRate * (0.95 + Math.random() * 0.1);
        this.drawStrip();
      },
      drugOf(k) { return this.cfg.drugs.find(d => d.k === (k || this.drug)); },
      modOf(k) { return this.cfg.mods[k || this.mod]; },
      busy() { return this.phase !== 'idle'; },

      // What the drug does to force and rate in a given perfusion fluid.
      // A competitive blocker abolishes the response of a drug acting through its own
      // receptor (a trace of the effect is left, as in a real preparation) and leaves
      // every other drug untouched.
      effect(dk, mk) {
        const d = this.drugOf(dk), m = this.modOf(mk);
        if (m.blocks && d.rec && m.blocks === d.rec) return { f: 1 + (d.force - 1) * 0.06, r: 1 + (d.rate - 1) * 0.06, blocked: true };
        return { f: d.force, r: d.rate, blocked: false };
      },
      noisy(v) { return Math.max(0.05, v * (1 + gauss() * (this.cfg.noise ?? 0.03))); },

      // ---------- actions ----------
      add(dk = this.drug) {
        // cfg.canAdd lets the module refuse: no preparation on the stand, or the solution not made
        if (this.cfg.canAdd && !this.cfg.canAdd(dk)) return false;
        if (this.phase === 'equil') { showFeedback('Wait for the blocker to equilibrate with the heart (or skip the wait).', true); return false; }
        if (this.busy()) { showFeedback(this.phase === 'hold' ? 'Wash the heart with fresh Ringer before the next drug.' : 'A response is being recorded. Wait for the contact time to finish.', true); return false; }
        const d = this.drugOf(dk);
        let flag = '';
        if (this.restLeft > 1) { flag = 'early'; showFeedback(`⚠ Drug given only ${fmtMS(this.cfg.rest - this.restLeft)} after washing: the beat had not returned to basal, so this response is unreliable. Respect the time cycle.`, true); }
        const e = this.effect(dk, this.mod);
        let fT = this.noisy(e.f), rT = this.noisy(e.r);
        if (flag) { fT = 1 + (fT - 1) * 0.7; rT = 1 + (rT - 1) * 0.7; }
        this.restLeft = 0; cancelWait();
        this.fTar = fT; this.rTar = rT;
        this.pending = { dk, flag, x0: this.x, mod: this.mod, fT, rT };
        this.pending.xd = this.x;
        this.phase = 'contact'; this.phaseT = 0; this.syrAnim = 1; this.waitKind = 'contact';
        startWait(`Contact time: ${d.short} ${d.dose} mL`, this.cfg.contact, () => this.endContact());
        beep('click'); setPhase('Recording response…');
        if (!flag) showFeedback(`${d.short} ${d.dose} mL injected into the cannula. Recording for the ${this.cfg.contact}-s contact time.`);
        this.renderPanel();
        return true;
      },
      endContact() {
        const c = this.cfg, p = this.pending, d = this.drugOf(p.dk);
        this.advance(c.contact - this.phaseT, true);
        this.fMul = p.fT; this.rMul = p.rT;
        this.phase = 'hold'; this.waitKind = null;
        const r = {
          n: this.responses.length + 1, dk: p.dk, mod: p.mod, flag: p.flag,
          force: +(this.f0 * p.fT).toFixed(1), rate: +(this.r0 * p.rT).toFixed(0),
          fPct: +(p.fT * 100).toFixed(1), rPct: +(p.rT * 100).toFixed(1),
          x0: p.x0, xd: p.xd, x1: null
        };
        r.label = c.labelFor ? c.labelFor(r) : d.short;
        this.responses.push(r); this.pending = r;
        c.onResponse && c.onResponse(r);
        if (this.autoWash) this.wash();
        else { showFeedback(`Peak response: force <b>${fx(r.fPct, 0)}%</b>, rate <b>${fx(r.rPct, 0)}%</b> of basal. Press <b>Wash</b> to perfuse with fresh ${c.perfusate}.`); setPhase('Contact over: wash'); }
        this.renderPanel(); c.onUpdate && c.onUpdate();
      },
      wash() {
        if (this.phase !== 'hold') {
          if (this.phase === 'idle') { this.washAnim = 1; this.restLeft = 0; showFeedback('Heart perfused with fresh Ringer.'); }
          return;
        }
        this.phase = 'wash'; this.phaseT = 0; this.washAnim = 1;
        this.fTar = 1; this.rTar = 1;
        beep('low'); setPhase('Washing…');
      },
      endWash() {
        this.fMul = 1; this.rMul = 1;
        if (this.pending) { this.pending.x1 = this.x; this.marks.push({ x: (this.pending.xd + this.pending.x1) / 2, xd: this.pending.xd, label: this.pending.label, flag: this.pending.flag }); }
        this.pending = null; this.phase = 'idle';
        this.restLeft = this.cfg.rest; this.waitKind = 'rest';
        startWait('Return to basal (time cycle)', this.cfg.rest, () => { this.restLeft = 0; this.waitKind = null; showFeedback('The beat is back to basal. Give the next drug.'); this.renderPanel(); });
        showFeedback(`Washed out. Allow the ${fmtMS(this.cfg.rest)} recovery period so the beat returns to basal.`);
        setPhase('Recovering'); this.drawStrip(); this.renderPanel(); this.cfg.onUpdate && this.cfg.onUpdate();
      },
      requestMod(mk) {
        if (mk === this.mod) return;
        if (this.cfg.canMod && !this.cfg.canMod(mk)) { this.cfg.onModSync && this.cfg.onModSync(); return; }
        if (this.busy() && this.phase !== 'equil') { showFeedback('Finish the current response (and wash) before changing the perfusion fluid.', true); this.cfg.onModSync && this.cfg.onModSync(); return; }
        const m = this.modOf(mk);
        this.mod = mk; cancelWait(); this.restLeft = 0;
        this.fTar = 1; this.rTar = 1;
        this.pushBeats(4);
        this.mods.push({ x: this.x, label: m.tag || m.label });
        this.washAnim = 1;
        if (m.equil) {
          this.phase = 'equil'; this.waitKind = 'equil';
          startWait(`Equilibration: ${m.tag || m.label}`, m.equil, () => { this.phase = 'idle'; this.waitKind = null; showFeedback(`${m.label}: equilibrated. Repeat the drugs now.`); this.renderPanel(); this.cfg.onUpdate && this.cfg.onUpdate(); });
          showFeedback(`The heart is now perfused with ${m.label}. Allow ${fmtMS(m.equil)} equilibration before re-testing the drugs.`);
        } else showFeedback(`Perfusion fluid changed to ${m.label}.`);
        this.drawStrip(); this.renderPanel(); this.cfg.onUpdate && this.cfg.onUpdate();
      },
      // bring the preparation to a quiet basal state at once (finishing any running response)
      settle() {
        if (this.phase === 'contact') { cancelWait(); this.endContact(); }
        if (this.phase === 'hold' || this.phase === 'wash') {
          if (this.pending) { this.pending.x1 = this.x; this.marks.push({ x: (this.pending.xd + this.pending.x1) / 2, xd: this.pending.xd, label: this.pending.label, flag: this.pending.flag }); this.pending = null; }
          this.phase = 'idle';
        }
        if (this.phase === 'equil') this.phase = 'idle';
        cancelWait(); this.restLeft = 0; this.waitKind = null;
        this.fMul = 1; this.rMul = 1; this.fTar = 1; this.rTar = 1;
      },

      // ---------- instant (non-animated) responses, for planned runs and reference datasets ----------
      instant(dk, noiseFree) {
        const c = this.cfg, d = this.drugOf(dk);
        this.settle();
        const e = this.effect(dk, this.mod);
        const fT = noiseFree ? e.f : this.noisy(e.f), rT = noiseFree ? e.r : this.noisy(e.r);
        const x0 = this.x;
        this.pushBeats(3);                       // a few basal beats before the injection
        const xd = this.x;
        this.pushBeats(c.beatsPerResp ?? 7, fT, rT, true);   // the response itself
        this.pushBeats(3);                       // back to basal after washing
        const r = {
          n: this.responses.length + 1, dk, mod: this.mod, flag: '',
          force: +(this.f0 * fT).toFixed(1), rate: +(this.r0 * rT).toFixed(0),
          fPct: +(fT * 100).toFixed(1), rPct: +(rT * 100).toFixed(1),
          x0, xd, x1: this.x
        };
        r.label = c.labelFor ? c.labelFor(r) : d.short;
        this.responses.push(r); this.marks.push({ x: (xd + this.x) / 2, xd, label: r.label });
        c.onResponse && c.onResponse(r);
        return r;
      },
      instantMod(mk) {
        this.settle(); const m = this.modOf(mk);
        this.mod = mk; this.pushBeats(3);
        this.mods.push({ x: this.x, label: m.tag || m.label });
        this.pushBeats(2);
      },
      finishInstant() { this.phase = 'idle'; this.fMul = 1; this.rMul = 1; this.drawStrip(); this.renderPanel(); this.cfg.onUpdate && this.cfg.onUpdate(); },
      removeLast() {
        if (this.busy() && this.phase !== 'equil') { showFeedback('Wait until the current response is complete.', true); return; }
        const r = this.responses.pop(); if (!r) return;
        this.marks.pop();
        this.trace = this.trace.filter(p => p[0] <= r.x0); this.x = r.x0;
        this.mods = this.mods.filter(m => m.x <= r.x0);
        if (!this.trace.length) this.trace = [[0, 0]];
        this.restLeft = 0; cancelWait();
        showFeedback(`Response #${r.n} (${r.label}) discarded.`);
        this.drawStrip(); this.renderPanel(); this.cfg.onUpdate && this.cfg.onUpdate();
      },

      // ---------- the beating record ----------
      // One beat: a fast systolic upstroke to the peak, then a slower diastolic fall to the
      // base line, so the record looks like a Starling heart tracing rather than a sine wave.
      beatShape(p) {
        if (p < 0.30) return Math.sin(p / 0.30 * Math.PI / 2);
        if (p < 0.78) return Math.pow(Math.cos((p - 0.30) / 0.48 * Math.PI / 2), 1.4);
        return 0;
      },
      xRate() { return this.cfg.xPerSec ?? 2.4; },
      // Draw `n` whole beats straight into the trace at the given multipliers.
      pushBeats(n, fMul = 1, rMul = 1, mark) {
        const steps = 12;
        for (let b = 0; b < n; b++) {
          const period = 60 / (this.r0 * rMul), w = period * this.xRate();
          for (let i = 0; i <= steps; i++) {
            const p = i / steps;
            this.trace.push([this.x + w * p, this.f0 * fMul * this.beatShape(p)]);
          }
          this.x += w;
        }
        if (mark) this.lastBeat = this.x;
      },
      advance(dt, silent) {
        this.x += this.xRate() * Math.max(0, dt);
        if (silent) return;
        const last = this.trace[this.trace.length - 1];
        if (this.x - last[0] >= 0.3) this.trace.push([this.x, this.height()]);
      },
      height() { return this.f0 * this.fMul * this.beatShape(this.bp % 1); },

      // ---------- per-frame ----------
      tick(dt, dtR) {
        const c = this.cfg;
        // force and rate ease towards their targets, as a drug takes hold or washes out
        const tau = this.phase === 'wash' ? (c.washTau ?? 4) : (c.tau ?? 6);
        const k = 1 - Math.exp(-dt / tau);
        this.fMul += (this.fTar - this.fMul) * k;
        this.rMul += (this.rTar - this.rMul) * k;
        // The heart beats whatever the phase. At 20x and 60x one frame covers several beats,
        // so the cycle is stepped in small slices: the drum then carries a proper train of
        // beats rather than a few tall spikes.
        const beatsBefore = Math.floor(this.bp);
        const perBeat = 60 / Math.max(1, this.r0 * this.rMul);
        const slices = Math.min(40, Math.max(1, Math.ceil(dt / (perBeat / 12))));
        for (let i = 0; i < slices; i++) {
          this.bp += (this.r0 * this.rMul) / 60 * (dt / slices);
          this.advance(dt / slices);
        }
        if (Math.floor(this.bp) > beatsBefore) { this.beatFlash = 1; }
        if (this.phase === 'contact') {
          this.phaseT += Math.min(dt, c.contact - this.phaseT);
        } else if (this.phase === 'wash') {
          const dur = c.washSecs ?? 10;
          this.phaseT += Math.min(dt, dur - this.phaseT);
          if (this.phaseT >= dur) this.endWash();
        }
        if (this.restLeft > 0 && this.waitKind === 'rest') this.restLeft = WAIT ? WAIT.left : 0;
        this.washAnim = Math.max(0, this.washAnim - dtR * 0.6);
        this.syrAnim = Math.max(0, this.syrAnim - dtR * 0.8);
        this.beatFlash = Math.max(0, this.beatFlash - dtR * 3.2);
        if (Math.random() < dtR * 4) this.drawStrip();
        this.drawScene(dtR);
      },

      // ---------- scene ----------
      buildScene() {
        const c = this.cfg, svg = $('scene');
        svg.innerHTML = `
          <defs>
            <filter id="sh" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="2" dy="4" stdDeviation="3.5" flood-color="#050811" flood-opacity="0.5"/></filter>
            <filter id="shSmall" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="1" dy="2" stdDeviation="1.5" flood-color="#050811" flood-opacity="0.45"/></filter>
            <filter id="glowGold" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="glowGreen" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="traceGlow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="0.6" flood-color="#ffffff" flood-opacity="0.8"/></filter>
            <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#334155"/><stop offset="35%" stop-color="#1e293b"/><stop offset="85%" stop-color="#0f172a"/><stop offset="100%" stop-color="#020617"/></linearGradient>
            <radialGradient id="labSpot" cx="50%" cy="32%" r="68%"><stop offset="0%" stop-color="#60a5fa" stop-opacity="0.18"/><stop offset="45%" stop-color="#38bdf8" stop-opacity="0.06"/><stop offset="100%" stop-color="#000000" stop-opacity="0.55"/></radialGradient>
            <pattern id="tilePat" width="60" height="34" patternUnits="userSpaceOnUse"><rect width="59" height="33" fill="#1e293b" fill-opacity="0.35" stroke="#475569" stroke-width="0.8" stroke-opacity="0.3"/><line x1="0" y1="0" x2="59" y2="0" stroke="#94a3b8" stroke-width="0.6" stroke-opacity="0.25"/></pattern>
            <linearGradient id="benchSurface" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e2530"/><stop offset="25%" stop-color="#141a22"/><stop offset="70%" stop-color="#0d1117"/><stop offset="100%" stop-color="#06090d"/></linearGradient>
            <linearGradient id="benchBevel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#94a3b8"/><stop offset="40%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#334155"/></linearGradient>
            <linearGradient id="glassCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.65"/><stop offset="10%" stop-color="#ffffff" stop-opacity="0.5"/><stop offset="30%" stop-color="#f0f9ff" stop-opacity="0.12"/><stop offset="65%" stop-color="#e0f2fe" stop-opacity="0.18"/><stop offset="90%" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="100%" stop-color="#bae6fd" stop-opacity="0.6"/></linearGradient>
            <linearGradient id="glassEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.85"/><stop offset="30%" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="70%" stop-color="#38bdf8" stop-opacity="0.75"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0.85"/></linearGradient>
            <linearGradient id="ringerFluid" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="25%" stop-color="#bae6fd" stop-opacity="0.32"/><stop offset="70%" stop-color="#7dd3fc" stop-opacity="0.38"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0.5"/></linearGradient>
            <linearGradient id="steelVert" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#334155"/><stop offset="18%" stop-color="#94a3b8"/><stop offset="42%" stop-color="#ffffff"/><stop offset="68%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
            <linearGradient id="steelHoriz" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="25%" stop-color="#f8fafc"/><stop offset="65%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>
            <linearGradient id="castIron" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="20%" stop-color="#334155"/><stop offset="65%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
            <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="25%" stop-color="#eab308"/><stop offset="60%" stop-color="#ca8a04"/><stop offset="85%" stop-color="#a16207"/><stop offset="100%" stop-color="#713f12"/></linearGradient>
            <linearGradient id="brassHoriz" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="30%" stop-color="#eab308"/><stop offset="70%" stop-color="#ca8a04"/><stop offset="100%" stop-color="#713f12"/></linearGradient>
            <linearGradient id="siliconeTube" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#94a3b8" stop-opacity="0.85"/><stop offset="28%" stop-color="#f8fafc" stop-opacity="0.95"/><stop offset="65%" stop-color="#cbd5e1" stop-opacity="0.6"/><stop offset="100%" stop-color="#64748b" stop-opacity="0.85"/></linearGradient>
            <radialGradient id="myocard" cx="34%" cy="24%" r="84%"><stop offset="0%" stop-color="#e6a3a9"/><stop offset="24%" stop-color="#cd838e"/><stop offset="58%" stop-color="#ad5e6c"/><stop offset="84%" stop-color="#8f4654"/><stop offset="100%" stop-color="#753543"/></radialGradient>
            <radialGradient id="atrium" cx="38%" cy="26%" r="86%"><stop offset="0%" stop-color="#cf8c97"/><stop offset="45%" stop-color="#a95f6e"/><stop offset="100%" stop-color="#7d3747"/></radialGradient>
            <filter id="softGloss" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter>
            <linearGradient id="kymoPaper" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b9c3d0"/><stop offset="8%" stop-color="#eef2f6"/><stop offset="34%" stop-color="#ffffff"/><stop offset="62%" stop-color="#fcfdff"/><stop offset="88%" stop-color="#dde3ea"/><stop offset="100%" stop-color="#aab4c2"/></linearGradient>
            <linearGradient id="rubberTube" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde68a"/><stop offset="28%" stop-color="#f5c451"/><stop offset="68%" stop-color="#d8a23f"/><stop offset="100%" stop-color="#a87a25"/></linearGradient>
            <clipPath id="drumClip"><rect x="690" y="34" width="250" height="294" rx="4"/></clipPath>
            <clipPath id="resClip"><rect x="72" y="36" width="106" height="132" rx="14"/></clipPath>
          </defs>

          <rect width="1000" height="355" fill="url(#wallGrad)"/>
          <rect width="1000" height="355" fill="url(#tilePat)"/>
          <rect width="1000" height="355" fill="url(#labSpot)"/>

          <!-- wall shelf for the Mariotte bottle -->
          <rect x="52" y="172" width="146" height="7" rx="2" fill="url(#steelHoriz)" filter="url(#shSmall)"/>
          <polygon points="66,179 66,197 82,179" fill="#475569"/>
          <polygon points="184,179 184,197 168,179" fill="#475569"/>

          <ellipse cx="376" cy="334" rx="96" ry="7" fill="#000" opacity="0.45" filter="url(#shSmall)"/>
          <ellipse cx="255" cy="358" rx="44" ry="5" fill="#000" opacity="0.4" filter="url(#shSmall)"/>
          <ellipse cx="815" cy="358" rx="134" ry="9" fill="#000" opacity="0.55" filter="url(#shSmall)"/>
          <rect x="0" y="352" width="1000" height="3" fill="url(#benchBevel)"/>
          <rect x="0" y="355" width="1000" height="45" fill="url(#benchSurface)"/>
          <line x1="0" y1="358" x2="1000" y2="358" stroke="#ffffff" stroke-opacity="0.08" stroke-width="1"/>

          <!-- ============ MARIOTTE BOTTLE: RINGER AT CONSTANT PRESSURE ============ -->
          <g id="reservoirAssembly">
            <rect x="70" y="34" width="110" height="136" rx="16" fill="url(#glassCyl)" stroke="url(#glassEdge)" stroke-width="2.2" filter="url(#sh)"/>
            <rect x="108" y="22" width="34" height="14" rx="3" fill="url(#glassCyl)" stroke="#7aa7c0" stroke-width="1.5"/>
            <rect x="110" y="16" width="30" height="11" rx="3" fill="#78350f" stroke="#451a03" stroke-width="0.8"/>
            <rect x="123" y="6" width="4" height="150" rx="1.5" fill="url(#glassCyl)" stroke="#94a3b8" stroke-width="0.6"/>
            <g clip-path="url(#resClip)">
              <rect id="resFluid" x="72" y="62" width="106" height="106" fill="url(#ringerFluid)"/>
              <ellipse cx="125" cy="62" rx="53" ry="4.5" fill="#e0f2fe" opacity="0.6"/>
            </g>
            <rect x="76" y="44" width="6" height="116" rx="3" fill="#ffffff" opacity="0.38"/>
            <rect x="83" y="84" width="84" height="52" rx="3" fill="#ffffff" opacity="0.95" stroke="#0284c7" stroke-width="1.2" filter="url(#shSmall)"/>
            <text x="125" y="101" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0369a1" letter-spacing="0.5">${c.perfusate}</text>
            <text x="125" y="115" text-anchor="middle" font-size="8" font-weight="700" fill="#0284c7">${c.temp}</text>
            <text x="125" y="126" text-anchor="middle" font-size="6" font-weight="600" fill="#64748b">Constant pressure • pH 7.2</text>
            <rect x="120" y="168" width="10" height="6" fill="url(#glassCyl)" stroke="#7aa7c0"/>
            <text x="125" y="196" text-anchor="middle" font-size="7.5" font-weight="800" fill="#94a3b8" letter-spacing="0.4">MARIOTTE BOTTLE</text>
          </g>
          <!-- feed line: amber rubber tubing from the bottle up into the cannula's side arm -->
          <path d="M125 170 L125 236 L300 236 Q316 236 316 220 L316 166 Q316 150 332 150 L356 150" fill="none" stroke="url(#rubberTube)" stroke-width="7" stroke-linecap="round" filter="url(#shSmall)"/>
          <path d="M125 174 L125 233 L300 233 Q313 233 313 219 L313 166 Q313 153 330 153 L356 153" fill="none" stroke="#fef3c7" stroke-width="1.6" opacity="0.5"/>
          <circle cx="228" cy="236" r="10" fill="url(#brass)" stroke="#78350f" stroke-width="1.2" filter="url(#shSmall)"/>
          <g id="tap" style="transform-origin: 228px 236px;">
            <rect x="218" y="232" width="20" height="8" rx="2.5" fill="#1e293b" stroke="#475569"/>
            <rect x="226" y="227" width="4" height="18" rx="1.5" fill="#f8fafc"/>
          </g>
          <text x="228" y="260" text-anchor="middle" font-size="7.5" font-weight="800" fill="#94a3b8">INLET TAP</text>

          <!-- ============ RETORT STAND ============ -->
          <rect x="215" y="348" width="80" height="10" rx="3" fill="url(#castIron)" stroke="#475569" stroke-width="1" filter="url(#shSmall)"/>
          <rect x="246" y="342" width="18" height="7" rx="2" fill="url(#steelHoriz)"/>
          <rect x="250" y="18" width="10" height="326" fill="url(#steelVert)"/>
          <rect x="244" y="71" width="22" height="20" rx="3.5" fill="url(#castIron)" stroke="#475569" stroke-width="0.8" filter="url(#shSmall)"/>
          <rect x="256" y="77" width="196" height="6" fill="url(#steelHoriz)"/>

          <!-- ============ CANNULATED FROG HEART, HANGING FROM THE CANNULA ============ -->
          <!-- vertical glass cannula, clamped to the stand, fed through its side arm -->
          <rect x="364" y="72" width="24" height="13" rx="3" fill="url(#castIron)" stroke="#475569" stroke-width="0.8" filter="url(#shSmall)"/>
          <path d="M352 150 L370 150" fill="none" stroke="url(#glassCyl)" stroke-width="8" stroke-linecap="round"/>
          <path d="M352 150 L370 150" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.5"/>
          <rect x="369" y="80" width="14" height="110" rx="3" fill="url(#glassCyl)" stroke="url(#glassEdge)" stroke-width="1.6" filter="url(#shSmall)"/>
          <rect x="372.5" y="96" width="7" height="92" rx="2.5" fill="url(#ringerFluid)" opacity="0.9"/>
          <rect x="371" y="86" width="3" height="98" rx="1.5" fill="#ffffff" opacity="0.5"/>
          <polygon points="369,188 383,188 379.5,199 372.5,199" fill="url(#glassCyl)" stroke="url(#glassEdge)" stroke-width="1.2"/>
          <ellipse cx="376" cy="79" rx="11" ry="3.5" fill="url(#glassCyl)" stroke="#7aa7c0" stroke-width="1"/>
          <text x="392" y="126" font-size="7" font-weight="800" fill="#cbd5e1" letter-spacing="0.3">CANNULA</text>
          <text x="392" y="136" font-size="6" font-weight="600" fill="#64748b">in the sinus venosus</text>

          <!-- the heart itself, hanging free, with the drop it sheds from the apex -->
          <g id="heart">${this.heartPhotoHTML()}</g>
          <circle id="drip" r="2.6" fill="#bae6fd" opacity="0" filter="url(#shSmall)"/>
          <g id="wasteBeaker" filter="url(#shSmall)">
            <polygon points="360,316 364,352 392,352 396,316" fill="url(#glassCyl)" stroke="#64748b" stroke-width="1" opacity="0.85"/>
            <polygon points="362,334 364,351 392,351 394,334" fill="#38bdf8" opacity="0.4"/>
            <text x="378" y="346" font-size="5.5" font-weight="700" fill="#cbd5e1" text-anchor="middle">WASTE</text>
          </g>

          <!-- ============ STARLING HEART LEVER ============ -->
          <line id="thread" stroke="#e2e8f0" stroke-width="1" stroke-linecap="round" opacity="0.85"/>
          <ellipse cx="330" cy="352" rx="24" ry="4.5" fill="url(#castIron)" stroke="#475569" stroke-width="0.8"/>
          <rect x="325.5" y="300" width="9" height="52" fill="url(#steelVert)"/>
          <rect x="319" y="291" width="22" height="13" rx="3" fill="url(#castIron)" stroke="#475569" stroke-width="0.8" filter="url(#shSmall)"/>
          <line id="lever" stroke="url(#steelHoriz)" stroke-width="3" stroke-linecap="round" filter="url(#shSmall)"/>
          <circle id="pivot" cx="330" cy="300" r="6.5" fill="url(#brass)" stroke="#78350f" stroke-width="1" filter="url(#shSmall)"/>
          <circle cx="330" cy="300" r="2.5" fill="#3b2003"/>
          <circle id="counterW" r="7" fill="url(#brass)" stroke="#78350f" stroke-width="1" filter="url(#shSmall)"/>
          <text x="150" y="330" font-size="7.5" font-weight="800" fill="#94a3b8">STARLING HEART LEVER</text>

          <!-- ============ SYRINGE (INJECTION INTO THE CANNULA) ============ -->
          <g id="syringe" opacity="0" filter="url(#shSmall)">
            <rect x="196" y="120" width="16" height="70" rx="3" fill="url(#glassCyl)" stroke="#64748b" stroke-width="1.2"/>
            <rect id="syrFluid" x="198" y="140" width="12" height="48" fill="#a78bfa" opacity="0.75"/>
            <rect id="syrPl" x="200" y="110" width="8" height="30" rx="1.5" fill="url(#steelVert)"/>
            <ellipse cx="204" cy="110" rx="9" ry="2.8" fill="url(#steelHoriz)"/>
            <line x1="204" y1="190" x2="204" y2="230" stroke="#cbd5e1" stroke-width="1.6"/>
          </g>

          <!-- ============ KYMOGRAPH ============ -->
          <g id="kymographBase" filter="url(#sh)">
            <rect x="680" y="328" width="270" height="36" rx="5" fill="url(#castIron)" stroke="#475569" stroke-width="1.2"/>
            <rect x="765" y="336" width="100" height="22" rx="3" fill="url(#brass)" stroke="#78350f" stroke-width="0.8"/>
            <text x="815" y="345" text-anchor="middle" font-size="6.2" font-weight="800" fill="#3b2003" letter-spacing="0.5">SHERRINGTON KYMOGRAPH</text>
            <text x="815" y="353" text-anchor="middle" font-size="5" font-weight="700" fill="#583101">C.F. PALMER (LONDON) LTD.</text>
            <rect x="696" y="335" width="46" height="23" rx="3" fill="#090d14" stroke="#334155" stroke-width="0.8"/>
            <line x1="719" y1="352" x2="710" y2="340" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/>
            <text x="719" y="354" font-size="5" font-weight="700" fill="#94a3b8" text-anchor="middle">GEAR</text>
            <rect x="888" y="335" width="46" height="23" rx="3" fill="#090d14" stroke="#334155" stroke-width="0.8"/>
            <circle cx="911" cy="346" r="4.5" fill="#b91c1c" stroke="#7f1d1d" stroke-width="0.8"/>
            <text x="911" y="354" font-size="5" font-weight="700" fill="#cbd5e1" text-anchor="middle">MOTOR</text>
          </g>
          <rect x="810" y="18" width="10" height="315" fill="url(#steelVert)"/>
          <rect x="794" y="14" width="42" height="12" rx="3" fill="url(#brassHoriz)" stroke="#78350f" stroke-width="0.8"/>
          <g id="kymographDrumAssembly">
            <ellipse cx="815" cy="34" rx="125" ry="9" fill="url(#brassHoriz)" stroke="#78350f" stroke-width="0.8"/>
            <rect x="690" y="34" width="250" height="294" fill="url(#kymoPaper)" filter="url(#sh)"/>
            <ellipse cx="815" cy="328" rx="125" ry="9" fill="url(#brassHoriz)" stroke="#78350f" stroke-width="0.8"/>
            <g clip-path="url(#drumClip)">
              <g id="drumStripes"></g>
              <polyline id="drumTrace" fill="none" stroke="#dc2626" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
              <g id="drumMarks"></g>
            </g>
            <rect x="690" y="34" width="250" height="294" fill="none" stroke="#1e293b" stroke-opacity="0.35" stroke-width="1.5"/>
            <g transform="translate(850, 42)">
              <rect x="0" y="0" width="84" height="20" rx="4" fill="#090d14" stroke="#334155" stroke-width="1" filter="url(#shSmall)"/>
              <circle id="drumLed" cx="10" cy="10" r="3.5" fill="#22c55e" filter="url(#glowGreen)"/>
              <text id="drumLabel" x="20" y="13.5" font-size="7.5" font-weight="700" fill="#4ade80" font-family="JetBrains Mono">RUNNING</text>
            </g>
            <circle id="penTip" r="3.2" fill="#dc2626" stroke="#7f1d1d" stroke-width="1" filter="url(#shSmall)"/>
          </g>
        `;
        // squared chart paper on the drum: the verticals travel with the record, the rulings do not
        const st = $('drumStripes');
        for (let i = 0; i < 16; i++) el('rect', { x: 680 + i * 20, y: 34, width: 0.8, height: 294, fill: '#64748b', opacity: .34 }, st);
        for (let i = 0; i <= 15; i++) el('rect', { x: 660, y: 34 + i * 20, width: 330, height: 0.8, fill: '#64748b', opacity: .24 }, st);
        this.drawScene(0);
      },

      penAt(h) { return [815, 250 - h * 2.6]; },

      // The heart is a photograph of the real cannulated preparation, clipped to its own
      // outline so none of the background shows. It is drawn once; the beat is a transform
      // applied in drawScene, which shortens and narrows it about the point of suspension.
      // Crop space is the photograph's own pixels (440 x 620); SUSP/APEX map it onto the bench.
      heartPhotoHTML() {
        const s = 62 / 464, IX = 376 - 229 * s, IY = 262 - 572 * s;   // apex -> (376, 262)
        // Traced from the photograph itself: the first and last tissue pixel of every
        // row (red channel well clear of the grey background), smoothed down each side.
        const outline = [
          [218, 73], [226, 92], [247, 111], [259, 131], [276, 150], [291, 169], [327, 188],
          [340, 207], [352, 227], [347, 246], [354, 265], [375, 284], [386, 303], [369, 323],
          [359, 342], [344, 361], [323, 380], [322, 399], [319, 418], [314, 438], [308, 457],
          [299, 476], [290, 495], [281, 514], [265, 534], [246, 553], [234, 572],
          [221, 572], [185, 553], [161, 534], [142, 514], [127, 495], [114, 476], [100, 457],
          [89, 438], [79, 418], [65, 399], [55, 380], [49, 361], [47, 342], [49, 323],
          [53, 303], [52, 284], [52, 265], [56, 246], [63, 227], [75, 207], [103, 188],
          [132, 169], [154, 150], [133, 131], [124, 111], [122, 92], [164, 73]
        ].map(([x, y]) => `${x},${y}`).join(' ');
        return `
          <defs><clipPath id="heartPhotoClip"><polygon points="${outline}"/></clipPath></defs>
          <g id="heartBeat">
            <g transform="translate(${IX.toFixed(2)} ${IY.toFixed(2)}) scale(${s.toFixed(5)})">
              <g clip-path="url(#heartPhotoClip)">
                <image href="../assets/img/frog/heart-cannulated-photo.webp" x="0" y="0" width="440" height="620" preserveAspectRatio="none"/>
              </g>
            </g>
            <path d="M 376 261 q -2.6 3.4 0 7 q 2.6 -3.6 0 -7 Z" fill="#bae6fd" opacity="0.75"/>
          </g>
          <path d="M 367 199 q 4.5 2.2 9 0" fill="none" stroke="#111827" stroke-width="1.1" stroke-linecap="round"/>
          <path d="M 367.4 196.5 q 4 2 8 0" fill="none" stroke="#1f2937" stroke-width="0.9" stroke-linecap="round"/>
          <path d="M 376 198 q 5 -3.5 7.5 -0.5 q -3 2.5 -7 1.5" fill="none" stroke="#1f2937" stroke-width="0.8"/>
          <text x="388" y="204" font-size="6" font-weight="700" fill="#fda4af">sinus venosus</text>`;
      },

      drawScene(dtR) {
        if (!$('lever')) return;                    // the bench is not on screen: nothing to move
        const c = this.beatShape(this.bp % 1);                 // 0 = diastole, 1 = peak systole
        const h = this.f0 * this.fMul * c;
        // The lever is pivoted on a pillar left of the heart. The thread from the apex pulls
        // on the long arm close to the fulcrum, so the writing point at the far end rises with
        // the beat; the counterweight sits on the short arm beyond the fulcrum.
        const P = [330, 300], [px, py] = this.penAt(h);
        const dx = px - P[0], dy = py - P[1], L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L;
        const A = [P[0] - ux * 42, P[1] - uy * 42];                 // counterweight end
        const T = [P[0] + ux * 46, P[1] + uy * 46];                 // where the thread is tied on
        $('lever').setAttribute('x1', A[0]); $('lever').setAttribute('y1', A[1]);
        $('lever').setAttribute('x2', px); $('lever').setAttribute('y2', py);
        $('counterW').setAttribute('cx', A[0] - ux * 10); $('counterW').setAttribute('cy', A[1] - uy * 10);
        $('penTip').setAttribute('cx', px); $('penTip').setAttribute('cy', py);

        // the beat: the hanging heart shortens and narrows about its point of suspension
        $('heartBeat').setAttribute('transform', `translate(376 200) scale(${(1 - 0.07 * c).toFixed(4)} ${(1 - 0.1774 * c).toFixed(4)}) translate(-376 -200)`);
        const apexY = 262 - c * 11;
        $('thread').setAttribute('x1', 376); $('thread').setAttribute('y1', apexY);
        $('thread').setAttribute('x2', T[0]); $('thread').setAttribute('y2', T[1]);

        // perfusate drips from the apex, faster while the heart is being washed through
        this._drip = ((this._drip || 0) + dtR * (this.washAnim > 0 ? 2.4 : 0.85)) % 1;
        const dp = $('drip');
        dp.setAttribute('cx', 376);
        dp.setAttribute('cy', apexY + 4 + this._drip * 58);
        dp.setAttribute('opacity', (this._drip < 0.85 ? 0.85 : 0) * (0.5 + this._drip * 0.5));
        $('tap').setAttribute('transform', this.washAnim > 0 ? 'rotate(90 228 236)' : '');
        if (typeof LabMicro !== 'undefined') LabMicro.tick(dtR, { reservoir: { id: 'resFluid', on: this.washAnim > 0 } });
        const sy = $('syringe');
        sy.setAttribute('opacity', this.syrAnim > 0 ? 1 : 0);
        $('syrPl').setAttribute('y', 110 + (1 - this.syrAnim) * 30);
        $('syrFluid').setAttribute('height', 48 * this.syrAnim);

        // the drum window: the pen is at x = 815 and older record lies to its left
        const pts = []; const sx = 1.6;
        for (let i = this.trace.length - 1; i >= 0; i--) {
          const [x, hh] = this.trace[i], X = 815 - (this.x - x) * sx;
          pts.push(`${X.toFixed(1)},${(250 - hh * 2.6).toFixed(1)}`);
          if (X < 680) break;
        }
        $('drumTrace').setAttribute('points', pts.join(' '));
        $('drumMarks').innerHTML =
          this.marks.filter(mk => this.x - mk.xd < 90).map(mk => { const X = 815 - (this.x - mk.xd) * sx; return `<line x1="${X}" x2="${X}" y1="268" y2="278" stroke="#b91c1c" stroke-width="1.2"/><text x="${X}" y="290" font-size="9" fill="#991b1b" text-anchor="middle" font-family="JetBrains Mono">${mk.label}</text>`; }).join('') +
          this.mods.filter(mk => this.x - mk.x < 90).map(mk => { const X = 815 - (this.x - mk.x) * sx; return `<line x1="${X}" x2="${X}" y1="60" y2="300" stroke="#6d28d9" stroke-dasharray="4 3"/>`; }).join('');
        $('drumStripes').setAttribute('transform', `translate(${-((this.x * sx) % 20)} 0)`);
      },

      drawStrip() {
        if (!$('kymoStrip')) return;
        const box = $('kymoStrip'); if (!box) return;
        const H = 170, base = 140, sy = 1.5, sx = 1.5;
        const W = Math.max(box.clientWidth || 800, this.x * sx + 60);
        const pts = this.trace.map(([x, h]) => `${(20 + x * sx).toFixed(1)},${(base - h * sy).toFixed(1)}`).join(' ');
        const marks = this.marks.map(mk => `<line x1="${20 + mk.xd * sx}" x2="${20 + mk.xd * sx}" y1="${base + 4}" y2="${base + 12}" stroke="#b91c1c"/><text x="${20 + mk.x * sx}" y="${base + 26}" font-size="10" text-anchor="middle" fill="${mk.flag ? '#be123c' : '#991b1b'}" font-family="JetBrains Mono">${mk.label}</text>`).join('');
        const mods = this.mods.map(mk => `<line x1="${20 + mk.x * sx}" x2="${20 + mk.x * sx}" y1="14" y2="${base + 8}" stroke="#7c3aed" stroke-dasharray="4 3"/><text x="${24 + mk.x * sx}" y="22" font-size="10" fill="#5b21b6" font-family="Inter">${mk.label}</text>`).join('');
        // squared chart paper, as the drum carries
        const grid = [`<rect x="0" y="0" width="${W}" height="${H}" fill="#fdfdfb"/>`];
        for (let gx = 0; gx <= W; gx += 15) grid.push(`<line x1="${gx}" x2="${gx}" y1="0" y2="${H}" stroke="#94a3b8" stroke-opacity=".3"/>`);
        for (let gy = H; gy >= 0; gy -= 15) grid.push(`<line x1="0" x2="${W}" y1="${gy}" y2="${gy}" stroke="#94a3b8" stroke-opacity=".22"/>`);
        for (let y = 0; y <= 60; y += 10) grid.push(`<line x1="0" x2="${W}" y1="${base - y * sy}" y2="${base - y * sy}" stroke="#475569" stroke-opacity=".3"/><text x="4" y="${base - y * sy - 2}" font-size="8" fill="#475569">${y}</text>`);
        box.innerHTML = `<svg width="${W}" height="${H}" style="display:block">${grid.join('')}<polyline points="${pts}" fill="none" stroke="#dc2626" stroke-width="1.3"/>${marks}${mods}<text x="${W - 8}" y="${H - 6}" text-anchor="end" font-size="9" fill="#475569">basal ${fx(this.f0, 1)} mm at ${fx(this.r0, 0)} beats/min • contact ${this.cfg.contact} s • heights in mm</text></svg>`;
        if (this.phase !== 'idle' || this._scrollEnd !== false) box.scrollLeft = box.scrollWidth;
      },

      // ---------- drug panel ----------
      renderPanel() {
        const c = this.cfg, box = $(c.panelId || 'obPanel'); if (!box) return;
        const d = this.drugOf();
        const chips = c.drugs.map(x => `<button class="chip ${x.k === this.drug ? 'on' : ''}" onclick="HEART.drug='${x.k}';HEART.renderPanel()" title="${x.name}">${x.chip || x.short}</button>`).join(' ');
        const canAdd = this.phase === 'idle';
        box.innerHTML = `
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-600">Drug to inject</div>
          <div class="flex flex-wrap gap-1">${chips}</div>
          <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700">${d.name}<br>${d.hidden ? '= test dose, strength not disclosed' : `${d.dose} mL into the cannula`}</div>
          <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700">Basal: ${fx(this.f0, 1)} mm force • ${fx(this.r0, 0)} beats/min<br>Now: ${fx(this.f0 * this.fMul, 1)} mm • ${fx(this.r0 * this.rMul, 0)} /min</div>
          <div class="grid grid-cols-2 gap-2">
            <button class="btn py-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow" ${canAdd ? '' : 'disabled'} onclick="HEART.add()">💉 Inject</button>
            <button class="btn py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200" ${this.phase === 'hold' ? '' : 'disabled'} onclick="HEART.wash()">🚿 Wash</button>
          </div>
          <div class="flex items-center justify-between">
            <label class="flex items-center gap-1.5 text-[11px] text-slate-600"><input type="checkbox" ${this.autoWash ? 'checked' : ''} onchange="HEART.autoWash=this.checked" class="accent-teal-600"> Auto-wash after contact</label>
            <button class="text-[11px] text-rose-600 hover:underline" onclick="HEART.removeLast()">↶ Discard last</button>
          </div>`;
        c.onPanel && c.onPanel();
      }
    };
