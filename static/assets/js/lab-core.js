// XPRISM shared simulation toolkit (tabs, sound, stats, charts, viva, steps)
// Extracted verbatim from the experiment pages; every module that includes it
// must define QUIZ, init() and buildResults().
    const $ = id => document.getElementById(id);
    const svgNS = "http://www.w3.org/2000/svg";
    function el(tag, attrs = {}, parent) {
      const e = document.createElementNS(svgNS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }
    function svgPoint(svg, evt) {
      const pt = svg.createSVGPoint();
      const src = evt.touches ? evt.touches[0] : evt;
      pt.x = src.clientX; pt.y = src.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    function gauss() {
      let u = 0, v = 0;
      while (u === 0) u = Math.random();
      while (v === 0) v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
    const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
    const sem = a => a.length < 2 ? 0 : sd(a) / Math.sqrt(a.length);
    const fx = (v, d = 1) => (v === null || v === undefined || !isFinite(v)) ? '—' : (+v).toFixed(d);
    const fmtMS = s => { s = Math.max(0, Math.round(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    const fmtHMS = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); return `${h}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
    const log10 = Math.log10;

    // ---- t-distribution (two-tailed p) via regularised incomplete beta ----
    function betacf(a, b, x) {
      let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
      if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
      for (let m = 1; m <= 200; m++) {
        const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
        d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
        d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d;
        const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-7) break;
      }
      return h;
    }
    function gammaln(x) {
      const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
      let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015;
      for (let j = 0; j < 6; j++) s += c[j] / ++y;
      return -t + Math.log(2.5066282746310005 * s / x);
    }
    function betai(a, b, x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
      return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
    }
    function tTest(a, b) { // unpaired Student's t (pooled variance)
      if (a.length < 2 || b.length < 2) return { t: NaN, df: NaN, p: NaN };
      const df = a.length + b.length - 2;
      const sp2 = ((a.length - 1) * sd(a) ** 2 + (b.length - 1) * sd(b) ** 2) / df;
      const se = Math.sqrt(sp2 * (1 / a.length + 1 / b.length));
      const t = se === 0 ? (mean(a) === mean(b) ? 0 : 99) : (mean(a) - mean(b)) / se;
      return { t, df, p: betai(df / 2, 0.5, df / (df + t * t)) };
    }
    const pLabel = p => !isFinite(p) ? '—' : p < 0.001 ? 'p < 0.001' : p < 0.01 ? 'p < 0.01' : p < 0.05 ? 'p < 0.05' : 'p > 0.05 (ns)';
    const stars = p => !isFinite(p) ? '' : p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : 'ns';
    function linreg(xs, ys) {
      const n = xs.length; if (n < 2) return null;
      const mx = mean(xs), my = mean(ys);
      let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
      const slope = sxy / sxx, intercept = my - slope * mx;
      return { slope, intercept, r2: syy === 0 ? 1 : (sxy * sxy) / (sxx * syy) };
    }
    // log-linear interpolation of the dose giving response `target` on an ascending curve [[dose, resp], ...]
    function interpDose(pts, target) {
      const s = pts.filter(p => p[0] > 0).slice().sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < s.length - 1; i++) {
        const [d1, r1] = s[i], [d2, r2] = s[i + 1];
        if ((r1 <= target && r2 >= target) && r2 !== r1) {
          const f = (target - r1) / (r2 - r1);
          return Math.pow(10, log10(d1) + f * (log10(d2) - log10(d1)));
        }
      }
      return NaN;
    }

    // ---- Sound ----
    let soundOn = true, synth = null;
    function beep(type = 'click') {
      if (!soundOn || typeof Tone === 'undefined') return;
      try {
        if (!synth) { Tone.start(); synth = new Tone.PolySynth(Tone.Synth).toDestination(); synth.volume.value = -16; }
        const n = { click: 'C6', ok: 'E5', warn: 'A3', done: 'G5', tick: 'C7', low: 'E3' }[type] || 'C6';
        synth.triggerAttackRelease(n, type === 'done' ? '8n' : '32n');
      } catch (e) { /* audio optional */ }
    }

    // ---- Feedback / stepper ----
    function showFeedback(msg, isAlert = false) {
      $('feedbackText').innerHTML = msg;
      const icon = $('feedbackIcon');
      icon.innerText = isAlert ? "⚠️" : "ℹ";
      icon.className = isAlert ? "text-amber-400 font-bold" : "text-teal-400 font-bold";
      if (isAlert) beep('warn');
    }
    function setPhase(t) { $('phaseIndicator').innerText = t || ''; }
    function renderSteps(steps) {
      let active = steps.findIndex(s => !s.done);
      $('stepper').innerHTML = steps.map((s, i) => {
        const cls = s.done ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : i === active ? 'bg-amber-50 text-amber-800 border-amber-300 ring-1 ring-amber-200' : 'bg-slate-50 text-slate-400 border-slate-200';
        return `<span class="px-2 py-1 rounded-md border ${cls}">${s.done ? '✓' : (i + 1)} ${s.t}</span>`;
      }).join('');
    }

    // ---- Speed ----
    let SPEED = 1, SPEEDS = [1, 5, 20, 60];
    function renderSpeed() {
      $('speedBtns').innerHTML = SPEEDS.map(s => `<button onclick="setSpeed(${s})" class="px-2 py-0.5 text-[11px] rounded font-mono font-semibold ${s === SPEED ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'}">${s}×</button>`).join('');
    }
    function setSpeed(s) { SPEED = s; renderSpeed(); beep('tick'); }

    // ---- Generic wait timer (simulated seconds) ----
    let WAIT = null;
    function startWait(title, seconds, onDone) {
      WAIT = { title, total: seconds, left: seconds, onDone };
      $('waitTitle').innerText = title; $('waitCard').classList.remove('hidden');
    }
    function skipWait() { if (WAIT) WAIT.left = 0; }
    function cancelWait() { WAIT = null; $('waitCard').classList.add('hidden'); }
    function tickWait(dtSim) {
      if (!WAIT) return;
      WAIT.left -= dtSim;
      $('waitClock').innerText = WAIT.total >= 3600 ? fmtHMS(WAIT.left) : fmtMS(WAIT.left);
      $('waitBar').style.width = `${clamp(100 * (1 - WAIT.left / WAIT.total), 0, 100)}%`;
      if (WAIT.left <= 0) { const w = WAIT; WAIT = null; $('waitCard').classList.add('hidden'); beep('done'); w.onDone && w.onDone(); }
    }
    let _lastTs = null;
    function startLoop(cb) {
      const f = ts => {
        if (_lastTs === null) _lastTs = ts;
        const dtR = Math.min(0.1, Math.max(0, (ts - _lastTs) / 1000)); _lastTs = ts;
        tickWait(dtR * SPEED);
        cb && cb(dtR * SPEED, dtR);
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }

    // ---- Tabs / modals ----
    function openModal(id) { $(id).classList.remove('hidden'); }
    function closeModal(id) { $(id).classList.add('hidden'); }
    function switchTab(tabId) {
      const map = { task: ['viewTask', 'tabTask'], experiment: ['viewExperiment', 'tabExperiment'], observation: ['viewObservation', 'tabObservation'] };
      Object.values(map).forEach(([v, t]) => {
        $(v).classList.add('hidden');
        const b = $(t); b.classList.remove('bg-teal-500', 'text-white', 'shadow'); b.classList.add('text-slate-300');
      });
      $(map[tabId][0]).classList.remove('hidden');
      $(map[tabId][1]).classList.add('bg-teal-500', 'text-white', 'shadow');
      if (tabId === 'observation') renderObservation();
    }

    // ---- Viva ----
    function renderQuiz() {
      $('quizScore').classList.add('hidden');
      $('quizBody').innerHTML = QUIZ.map((q, i) => `<div class="space-y-1.5" id="qwrap${i}">
        <p class="font-semibold text-slate-800">${i + 1}. ${q.q}</p>
        ${q.o.map((o, j) => `<label class="flex items-start gap-2 p-1.5 rounded hover:bg-slate-50 cursor-pointer"><input type="radio" name="q${i}" value="${j}" class="mt-0.5 accent-teal-600"><span>${o}</span></label>`).join('')}
        <p id="qexp${i}" class="hidden text-[11px] p-2 rounded"></p></div>`).join('');
    }
    function evaluateQuestions() {
      const ans = QUIZ.map((_, i) => document.querySelector(`input[name="q${i}"]:checked`)?.value);
      if (ans.some(a => a === undefined)) { const s = $('quizScore'); s.className = 'p-2.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200'; s.innerText = `Please answer all ${QUIZ.length} questions before submitting.`; return; }
      let score = 0;
      QUIZ.forEach((q, i) => {
        const ok = +ans[i] === q.a; if (ok) score++;
        const e = $('qexp' + i); e.classList.remove('hidden');
        e.className = `text-[11px] p-2 rounded ${ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`;
        e.innerHTML = `${ok ? '✓ Correct.' : `✗ Correct answer: <b>${q.o[q.a]}</b>.`} ${q.e || ''}`;
      });
      const s = $('quizScore'); s.className = `p-2.5 rounded-lg text-xs font-semibold ${score / QUIZ.length >= 0.6 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}`;
      s.innerText = `Viva score: ${score}/${QUIZ.length} (${Math.round(score / QUIZ.length * 100)}%)`;
      beep(score / QUIZ.length >= 0.6 ? 'done' : 'warn');
      $('quizBody').scrollTop = 0;
    }

    // ---- Results modal ----
    function openResultsModal() {
      const r = buildResults();
      $('resBody').innerHTML = r.rows.map(([k, v]) => `<div class="flex justify-between gap-3 border-b border-slate-100 pb-1"><span class="text-slate-500">${k}</span><span class="font-semibold text-slate-800 text-right">${v}</span></div>`).join('');
      $('resExplanation').innerHTML = r.text;
      openModal('modalResults');
    }
    // numeric answer verification (bioassays / unknowns)
    function verifyNumber(inputId, outId, truth, tolPct, unit, explain) {
      const v = parseFloat($(inputId).value), o = $(outId);
      if (!isFinite(v)) { o.className = 'text-xs font-semibold text-amber-700'; o.innerText = 'Enter a number first.'; return; }
      const err = Math.abs(v - truth) / truth * 100;
      const ok = err <= tolPct;
      o.className = `text-xs font-semibold ${ok ? 'text-emerald-700' : 'text-rose-700'}`;
      o.innerHTML = ok ? `✓ Accepted (${fx(err, 1)}% from the true value of ${fx(truth, 3)} ${unit}). ${explain || ''}` : `✗ ${fx(err, 0)}% away from the true value. Re-check your matching/calculation (accepted within ±${tolPct}%).`;
      beep(ok ? 'done' : 'warn');
    }

    // ---- SVG charts ----
    const PALETTE = { teal: '#7e13b5', indigo: '#4f46e5', rose: '#e11d48', amber: '#d97706', slate: '#475569', emerald: '#059669', sky: '#0284c7', violet: '#7c3aed' };
    function niceTicks(min, max, n = 5) {
      if (!(max > min)) { max = min + 1; }
      const span = max - min, step0 = span / n, mag = Math.pow(10, Math.floor(log10(step0)));
      const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n) || mag * 10;
      const out = []; for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(10));
      return out;
    }
    function chartFrame(svg, o) {
      svg.innerHTML = '';
      const W = +(svg.getAttribute('viewBox').split(' ')[2]), H = +(svg.getAttribute('viewBox').split(' ')[3]);
      const m = { l: 46, r: 12, t: 12, b: 38 };
      const X = v => m.l + (v - o.xMin) / (o.xMax - o.xMin) * (W - m.l - m.r);
      const Y = v => H - m.b - (v - o.yMin) / (o.yMax - o.yMin) * (H - m.t - m.b);
      const yt = o.yTicks || niceTicks(o.yMin, o.yMax, 5);
      yt.forEach(v => { el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: '#e2e8f0' }, svg); const t = el('text', { x: m.l - 5, y: Y(v) + 3, 'text-anchor': 'end', 'font-size': 9, fill: '#64748b' }, svg); t.textContent = o.yFmt ? o.yFmt(v) : +v.toFixed(3); });
      const xt = o.xTicks || niceTicks(o.xMin, o.xMax, 6).map(v => [v, o.xFmt ? o.xFmt(v) : +v.toFixed(3)]);
      xt.forEach(([v, lab]) => { el('line', { x1: X(v), x2: X(v), y1: H - m.b, y2: H - m.b + 4, stroke: '#94a3b8' }, svg); const t = el('text', { x: X(v), y: H - m.b + 14, 'text-anchor': 'middle', 'font-size': 9, fill: '#64748b' }, svg); t.textContent = lab; });
      el('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, stroke: '#475569' }, svg);
      el('line', { x1: m.l, x2: m.l, y1: m.t, y2: H - m.b, stroke: '#475569' }, svg);
      if (o.xLabel) { const t = el('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 10, fill: '#334155', 'font-weight': 600 }, svg); t.textContent = o.xLabel; }
      if (o.yLabel) { const t = el('text', { x: 11, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', 'font-size': 10, fill: '#334155', 'font-weight': 600, transform: `rotate(-90 11 ${(m.t + H - m.b) / 2})` }, svg); t.textContent = o.yLabel; }
      return { X, Y, W, H, m };
    }
    function emptyChart(svg, msg) {
      svg.innerHTML = '';
      const vb = svg.getAttribute('viewBox').split(' ');
      const t = el('text', { x: vb[2] / 2, y: vb[3] / 2, 'text-anchor': 'middle', 'font-size': 11, fill: '#94a3b8' }, svg); t.textContent = msg || 'No data yet';
    }
    // series: [{name, color, pts:[[x,y,err?]], dash, noLine, line:{slope,intercept,x1,x2}}]
    function lineChart(id, o) {
      const svg = $(id);
      const all = o.series.flatMap(s => s.pts);
      if (!all.length) { emptyChart(svg, o.empty); return; }
      const xs = all.map(p => p[0]), ys = all.map(p => p[1] + (p[2] || 0));
      const xMin = o.xMin ?? Math.min(...xs), xMax = o.xMax ?? Math.max(...xs);
      const pad = (xMax - xMin) * 0.05 || 1;
      const f = chartFrame(svg, { ...o, xMin: o.xMin ?? xMin - pad, xMax: o.xMax ?? xMax + pad, yMin: o.yMin ?? Math.min(0, ...all.map(p => p[1])), yMax: o.yMax ?? (Math.max(...ys) * 1.12 || 1) });
      (o.hlines || []).forEach(h => { el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.Y(h.y), y2: f.Y(h.y), stroke: h.color || '#94a3b8', 'stroke-dasharray': '4 3' }, svg); if (h.label) { const t = el('text', { x: f.W - f.m.r - 2, y: f.Y(h.y) - 3, 'text-anchor': 'end', 'font-size': 8.5, fill: h.color || '#64748b' }, svg); t.textContent = h.label; } });
      (o.vlines || []).forEach(h => { el('line', { x1: f.X(h.x), x2: f.X(h.x), y1: f.m.t, y2: f.H - f.m.b, stroke: h.color || '#94a3b8', 'stroke-dasharray': '3 3' }, svg); if (h.label) { const t = el('text', { x: f.X(h.x) + 3, y: f.m.t + 9, 'font-size': 8.5, fill: h.color || '#64748b' }, svg); t.textContent = h.label; } });
      o.series.forEach(s => {
        const pts = s.pts.slice().sort((a, b) => a[0] - b[0]);
        if (s.line) { el('line', { x1: f.X(s.line.x1), y1: f.Y(s.line.slope * s.line.x1 + s.line.intercept), x2: f.X(s.line.x2), y2: f.Y(s.line.slope * s.line.x2 + s.line.intercept), stroke: s.color, 'stroke-width': 1.5, 'stroke-dasharray': '5 3' }, svg); }
        if (!s.noLine && pts.length > 1) el('polyline', { points: pts.map(p => `${f.X(p[0])},${f.Y(p[1])}`).join(' '), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-dasharray': s.dash || '' }, svg);
        pts.forEach(p => {
          if (p[2]) { el('line', { x1: f.X(p[0]), x2: f.X(p[0]), y1: f.Y(p[1] - p[2]), y2: f.Y(p[1] + p[2]), stroke: s.color }, svg); [-1, 1].forEach(k => el('line', { x1: f.X(p[0]) - 3, x2: f.X(p[0]) + 3, y1: f.Y(p[1] + k * p[2]), y2: f.Y(p[1] + k * p[2]), stroke: s.color }, svg)); }
          el('circle', { cx: f.X(p[0]), cy: f.Y(p[1]), r: 3.2, fill: s.hollow ? '#fff' : s.color, stroke: s.color, 'stroke-width': 1.5 }, svg);
        });
      });
      // legend
      const named = o.series.filter(s => s.name);
      named.forEach((s, i) => { const x = f.m.l + 8, y = f.m.t + 8 + i * 12; el('rect', { x, y: y - 6, width: 10, height: 4, fill: s.color }, svg); const t = el('text', { x: x + 14, y: y - 1, 'font-size': 9, fill: '#334155' }, svg); t.textContent = s.name; });
    }
    // bars: [{label, v, e, color, note}]
    function barChart(id, o) {
      const svg = $(id);
      const bars = o.bars.filter(b => isFinite(b.v));
      if (!bars.length) { emptyChart(svg, o.empty); return; }
      const top = Math.max(...bars.map(b => b.v + (b.e || 0))) * 1.2 || 1;
      const n = o.bars.length;
      const f = chartFrame(svg, { ...o, xMin: 0, xMax: n, yMin: o.yMin ?? 0, yMax: o.yMax ?? top, xTicks: [] });
      const bw = (f.X(1) - f.X(0)) * 0.56;
      // a reference level drawn across the bars, e.g. a pharmacopoeial limit (same shape as lineChart's)
      (o.hlines || []).forEach(h => {
        el('line', { x1: f.m.l, x2: f.W - f.m.r, y1: f.Y(h.y), y2: f.Y(h.y), stroke: h.color || '#94a3b8', 'stroke-dasharray': '4 3' }, svg);
        if (h.label) { const t = el('text', { x: f.W - f.m.r - 2, y: f.Y(h.y) - 3, 'text-anchor': 'end', 'font-size': 8.5, fill: h.color || '#64748b' }, svg); t.textContent = h.label; }
      });
      o.bars.forEach((b, i) => {
        const cx = f.X(i + 0.5);
        const t = el('text', { x: cx, y: f.H - f.m.b + 13, 'text-anchor': 'middle', 'font-size': 9, fill: '#334155' }, svg); t.textContent = b.label;
        if (!isFinite(b.v)) return;
        el('rect', { x: cx - bw / 2, y: f.Y(Math.max(b.v, 0)), width: bw, height: Math.abs(f.Y(0) - f.Y(b.v)), fill: b.color || PALETTE.teal, rx: 2, opacity: .9 }, svg);
        if (b.e) { el('line', { x1: cx, x2: cx, y1: f.Y(b.v), y2: f.Y(b.v + b.e), stroke: '#0a1f44' }, svg); el('line', { x1: cx - 5, x2: cx + 5, y1: f.Y(b.v + b.e), y2: f.Y(b.v + b.e), stroke: '#0a1f44' }, svg); }
        if (b.note) { const s = el('text', { x: cx, y: f.Y(b.v + (b.e || 0)) - 4, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#0a1f44' }, svg); s.textContent = b.note; }
      });
    }
    // ---- small HTML helpers ----
    function tableHTML(head, rows, cls = '') {
      return `<table class="obs-table w-full text-[11px] text-center ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody class="font-mono">${rows.length ? rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${head.length}" class="text-slate-400 py-3 font-sans">No readings yet</td></tr>`}</tbody></table>`;
    }
    $('audioToggleBtn') && $('audioToggleBtn').addEventListener('click', () => {
      soundOn = !soundOn;
      $('audioToggleBtn').className = `p-2 rounded-lg transition ${soundOn ? 'bg-teal-100 hover:bg-teal-200 text-teal-800' : 'bg-slate-200 text-slate-500'}`;
      if (soundOn) beep('ok');
    });
    window.addEventListener('DOMContentLoaded', () => { renderSpeed(); renderQuiz(); init(); });

