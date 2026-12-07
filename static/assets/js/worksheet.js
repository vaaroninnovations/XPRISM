// XPRISM worksheet bench: run a protocol in order (optional), then calculate from your own readings.
// Needs lab-core.js. Extracted from the assay modules (39, 40) and generalised so that a module may
// skip the protocol and start straight on the worksheet, and so each part may carry a visual
// (gel, microscope field, plate, chart) above its text.
//
// A module defines CONFIG and QUIZ, then includes this file. CONFIG:
//   start, good, review, note           feedback strings
//   protocol: { title, steps[], traps[{t, note, why}] }   optional; technique errors make the readings noisier
//   build(errs) -> cases[]              makes the readings (called when the protocol is complete, or at once)
//   cases: [{ tab, title, visual?, text, fields[] }]  fields from num() / pickF()
//   chart()                             optional: draws the observation chart(s)
//   observe()                           optional: extra observation-sheet HTML into #extraBox
//   summary()                           optional: [[label, value], ...] rows for the results modal
// Technique errors, "Check my answers" and the reference answers are switched off in exam mode by bridge.js.
    const S = { cur: -1, ans: {}, checked: false, done: 0, errs: [], pool: [], built: false };
    const aKey = (c, f) => c + '.' + f;
    const esc = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const r3 = (v, d = 3) => +(+v).toFixed(d);
    const given = (c, f) => { const v = S.ans[aKey(c, f.id)]; return v === undefined ? '' : v; };
    const isRight = (c, f) => { const v = given(c, f); if (v === '') return false; return f.type === 'number' ? isFinite(+v) && Math.abs(+v - f.key) <= (f.tol || 0) : v === f.key; };
    const inExam = () => !!window.MCP_EXAM;
    const showMarks = () => S.checked && !inExam();
    const caseStats = i => { const fs = CONFIG.cases[i].fields; return { total: fs.length, done: fs.filter(f => given(i, f) !== '').length, right: fs.filter(f => isRight(i, f)).length }; };
    const totals = () => CONFIG.cases.reduce((a, _, i) => { const s = caseStats(i); return { total: a.total + s.total, done: a.done + s.done, right: a.right + s.right }; }, { total: 0, done: 0, right: 0 });
    const num = (id, q, key, tol, unit, why) => ({ id, q, type: 'number', key, tol, unit, why });
    const pickF = (id, q, options, key, why) => ({ id, q, options, key, why });
    const hasProtocol = () => !!(CONFIG.protocol && CONFIG.protocol.steps && CONFIG.protocol.steps.length);
    // the field of a part by id, for MCP_PROBE and summaries
    function fieldOf(tab, id) {
      const i = CONFIG.cases.findIndex(c => c.tab === tab); if (i < 0) return null;
      const f = CONFIG.cases[i].fields.find(x => x.id === id); return f ? { i, f } : null;
    }
    // MCP_PROBE helper: the answer the student gave to one numeric field, and its true value
    function wsProbe(tab, id, tolPct) {
      const r = fieldOf(tab, id); if (!r) return { given: '', truth: null, kind: 'number', tol: tolPct };
      return { given: given(r.i, r.f), truth: r.f.key, kind: r.f.type === 'number' ? 'number' : 'choice', tol: tolPct };
    }

    function fieldHTML(i, f) {
      const v = given(i, f), cls = showMarks() && v !== '' ? (isRight(i, f) ? 'ok-in' : 'bad-in') : '';
      const inp = f.type === 'number'
        ? `<input id="f_${i}_${f.id}" type="number" step="any" class="xb-in ${cls}" value="${esc(v)}" onchange="setAns(${i},'${f.id}',this.value)">${f.unit ? ` <span class="mono">${f.unit}</span>` : ''}`
        : `<select id="f_${i}_${f.id}" class="xb-in ${cls}" style="width:auto;max-width:100%" onchange="setAns(${i},'${f.id}',this.value)"><option value="">Choose…</option>${f.options.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      const why = showMarks() && f.why && v !== '' && !isRight(i, f) ? `<div style="font-size:11px;color:#9f1239;margin-top:3px">${f.why}</div>` : '';
      return `<div style="padding:7px 0;border-top:1px solid #e2e8f0"><label for="f_${i}_${f.id}" style="display:block;font-size:12.5px;color:#1e293b;margin-bottom:4px">${f.q}</label>${inp}${why}</div>`;
    }
    function protocolHTML() {
      const P = CONFIG.protocol, finished = S.done >= P.steps.length;
      return `<h3 style="font-size:15px;font-weight:700;color:#0a1f44">${P.title}</h3><p style="font-size:12.5px;color:#475569;margin:6px 0 10px">${finished ? 'Protocol complete. Your readings are on the next tabs.' : 'Click the next correct action. Some of the actions listed are mistakes.'}</p>
        <div class="xb-h">Completed steps</div><ol style="font-size:12.5px;color:#047857;padding-left:18px;margin-bottom:10px;list-style:decimal">${P.steps.slice(0, S.done).map(s => `<li>${s}</li>`).join('') || '<li style="list-style:none;margin-left:-18px;color:#94a3b8">None yet</li>'}</ol>
        ${finished ? '' : `<div class="xb-h">Available actions</div><div style="display:flex;flex-direction:column;gap:5px">${S.pool.filter(x => !x.used).map(x => `<button class="xb-btn sec" style="text-align:left;font-weight:500" onclick="doStep(${x.k})">${x.t}</button>`).join('')}</div>`}
        ${S.errs.length ? `<div class="xb-h" style="margin-top:12px">Technique notes</div><div>${S.errs.map(e => `<span class="flag">${e}</span>`).join(' ')}</div>` : ''}
        ${finished ? `<div style="margin-top:12px"><button class="xb-btn" onclick="goCase(0)">Go to the readings →</button></div>` : ''}`;
    }
    function renderBench() {
      const P = hasProtocol(), off = P ? 2 : 1;
      const tab = (i, name, done) => `<button class="${i === S.cur ? 'on' : ''} ${done ? 'done' : ''}" onclick="goCase(${i})"><span class="n">${i + off}</span>${name}</button>`;
      $('caseTabs').innerHTML = (P ? `<button class="${S.cur === -1 ? 'on' : ''} ${S.built ? 'done' : ''}" onclick="goCase(-1)"><span class="n">1</span>Protocol</button>` : '') +
        CONFIG.cases.map((x, i) => { const st = caseStats(i); return tab(i, x.tab, st.done === st.total); }).join('');
      if (S.cur < 0) $('caseBody').innerHTML = protocolHTML();
      else {
        const c = CONFIG.cases[S.cur];
        $('caseBody').innerHTML = `<h3 style="font-size:15px;font-weight:700;color:#0a1f44">${c.title}</h3>${c.visual ? `<div class="ws-visual" style="margin:8px 0">${typeof c.visual === 'function' ? c.visual() : c.visual}</div>` : ''}<div style="font-size:12.5px;line-height:1.6;color:#1e293b;margin:8px 0 10px">${c.text}</div>${c.fields.map(f => fieldHTML(S.cur, f)).join('')}
        <div style="display:flex;justify-content:space-between;margin-top:12px"><button class="xb-btn sec" ${S.cur > 0 || P ? '' : 'disabled'} onclick="goCase(${S.cur - 1})">← Previous</button><button class="xb-btn" ${S.cur < CONFIG.cases.length - 1 ? '' : 'disabled'} onclick="goCase(${S.cur + 1})">Next →</button></div>`;
        c.onShow && c.onShow();
      }
      const t = totals();
      $('progressBox').innerHTML = S.built ? `<div class="t">${t.done} of ${t.total} answers entered</div>${CONFIG.cases.map((x, i) => { const s = caseStats(i); return `${x.tab}: ${s.done}/${s.total}${showMarks() ? `, ${s.right} correct` : ''}`; }).join('<br>')}${P ? `<br>Technique errors: ${S.errs.length}` : ''}` : `<div class="t">Protocol: step ${S.done + 1} of ${CONFIG.protocol.steps.length}</div>Complete the protocol to get your readings.`;
    }
    function goCase(i) { if (i >= CONFIG.cases.length || (i < 0 && !hasProtocol())) return; S.cur = i; renderBench(); }
    function setAns(c, f, v) { S.ans[aKey(c, f)] = String(v).trim(); renderBench(); renderObservation(); }
    function buildData() { S.built = true; CONFIG.cases = CONFIG.build ? CONFIG.build(S.errs.length) : CONFIG.cases; }
    function doStep(k) {
      const P = CONFIG.protocol;
      if (k >= 100) { const tr = P.traps[k - 100]; S.errs.push(tr.note); S.pool.find(x => x.k === k).used = true; showFeedback(`Mistake: ${tr.why} This will affect your readings.`, true); renderBench(); return; }
      if (k !== S.done) { const n = 'step out of order'; if (!S.errs.includes(n)) S.errs.push(n); showFeedback('That is not the next step. Think about what must come first.', true); renderBench(); return; }
      S.pool.find(x => x.k === k).used = true; S.done++; beep('ok');
      if (S.done >= P.steps.length) { buildData(); showFeedback('Protocol complete. Your readings are ready.'); renderObservation(); } else showFeedback('Done. Choose the next step.');
      renderBench();
    }
    function resetPool() { S.pool = hasProtocol() ? shuffle([...CONFIG.protocol.steps.map((t, k) => ({ k, t })), ...(CONFIG.protocol.traps || []).map((x, i) => ({ k: 100 + i, t: x.t }))]) : []; }
    function submitEvaluation() {
      if (!S.built) { showFeedback('Complete the protocol first.', true); return; }
      S.checked = true; renderBench(); renderObservation();
      const t = totals();
      showFeedback(`${t.right} of ${t.total} answers are correct. Wrong answers are outlined in red, with a reason.`, t.right < t.total);
    }
    function runAllInstant() {
      if (!S.built) { if (hasProtocol()) { S.done = CONFIG.protocol.steps.length; S.pool.forEach(x => { x.used = true; }); } buildData(); }
      CONFIG.cases.forEach((c, i) => c.fields.forEach(f => { S.ans[aKey(i, f.id)] = String(f.key); }));
      S.checked = true; S.cur = 0; renderBench(); renderObservation();
      showFeedback(hasProtocol() ? 'Reference answers loaded. Study them, then restart and run the assay yourself.' : 'Reference answers loaded. Study them, then restart and work the data yourself.');
    }
    function newWorksheet() {
      S.ans = {}; S.checked = false; S.done = 0; S.errs = []; S.built = false; CONFIG.cases = [];
      resetPool();
      if (!hasProtocol()) buildData();
      S.cur = hasProtocol() ? -1 : 0;
      renderBench(); renderObservation(); showFeedback(CONFIG.start);
    }
    function renderObservation() {
      const heads = ['Part', 'Item', 'Your value', ...(showMarks() ? ['Expected'] : [])];
      const rows = CONFIG.cases.flatMap((c, i) => c.fields.filter(f => f.type === 'number').map(f => [c.tab, f.short || f.id, given(i, f) || '—', ...(showMarks() ? [f.key] : [])]));
      $('rawBox').innerHTML = tableHTML(heads, rows);
      if ($('extraBox')) $('extraBox').innerHTML = S.built && CONFIG.observe ? CONFIG.observe() : '';
      if (CONFIG.chart) CONFIG.chart();
      const t = totals(), pct = t.total ? t.right / t.total * 100 : 0;
      if (!S.built) { $('lblInference').innerText = 'Pending'; $('lblInferenceDetail').innerText = 'Complete the protocol to get your readings.'; }
      else if (t.done < t.total) { $('lblInference').innerText = 'Pending'; $('lblInferenceDetail').innerText = `${t.total - t.done} answers still to enter.`; }
      else if (!showMarks()) { $('lblInference').innerText = 'Worksheet complete'; $('lblInferenceDetail').innerText = inExam() ? 'Your answers are saved with this attempt and marked when you submit.' : 'Press "Check my answers" on the worksheet to see your marks.'; }
      else { $('lblInference').innerText = `${t.right} of ${t.total} correct (${fx(pct, 0)}%)`; $('lblInferenceDetail').innerHTML = (pct >= 80 ? CONFIG.good : CONFIG.review) + (S.errs.length ? ` Technique errors made the readings noisier: ${S.errs.join(', ')}.` : ''); }
    }
    function buildResults() {
      const t = totals();
      return {
        rows: [['Answers entered', `${t.done} / ${t.total}`], ['Answers correct', `${t.right} / ${t.total}`], ['Score', `${fx(t.total ? t.right / t.total * 100 : 0, 0)}%`],
          ...(hasProtocol() ? [['Technique errors', String(S.errs.length)]] : []),
          ...(CONFIG.summary && S.built ? CONFIG.summary() : []),
          ...CONFIG.cases.map((c, i) => { const s = caseStats(i); return [c.tab, `${s.right} / ${s.total}`]; })],
        text: CONFIG.note
      };
    }
    function init() { newWorksheet(); }

    // ---------- small visual helpers for worksheet parts ----------
    // a microplate as a heat map: rows[r][c] = absorbance; labels optional
    function plateSVG(grid, o = {}) {
      const R = grid.length, C = grid[0].length, cw = o.cell ?? 34, pad = 22, W = pad + C * cw + 8, H = pad + R * cw + 8;
      const max = o.max ?? Math.max(...grid.flat()), min = o.min ?? 0, hue = o.hue ?? 'violet';
      const col = v => { const k = clamp((v - min) / (max - min || 1), 0, 1); return hue === 'yellow' ? `rgb(${Math.round(255 - 10 * k)},${Math.round(255 - 40 * k)},${Math.round(235 - 200 * k)})` : hue === 'blue' ? `rgb(${Math.round(240 - 200 * k)},${Math.round(245 - 160 * k)},${Math.round(255 - 60 * k)})` : `rgb(${Math.round(250 - 120 * k)},${Math.round(240 - 200 * k)},${Math.round(250 - 70 * k)})`; };
      let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W * 1.4}px;display:block"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="10" fill="#f8fafc" stroke="#94a3b8"/>`;
      for (let c = 0; c < C; c++) s += `<text x="${pad + c * cw + cw / 2}" y="15" font-size="9" text-anchor="middle" fill="#64748b">${(o.colLabels || [])[c] ?? c + 1}</text>`;
      for (let r = 0; r < R; r++) {
        s += `<text x="11" y="${pad + r * cw + cw / 2 + 3}" font-size="9" text-anchor="middle" fill="#64748b">${(o.rowLabels || 'ABCDEFGH')[r]}</text>`;
        for (let c = 0; c < C; c++) { const v = grid[r][c]; s += `<circle cx="${pad + c * cw + cw / 2}" cy="${pad + r * cw + cw / 2}" r="${cw * 0.42}" fill="${v == null ? '#fff' : col(v)}" stroke="#64748b" stroke-width=".8"/>${o.values && v != null ? `<text x="${pad + c * cw + cw / 2}" y="${pad + r * cw + cw / 2 + 3}" font-size="${cw * 0.24}" text-anchor="middle" fill="#0f172a" font-family="JetBrains Mono">${(+v).toFixed(o.dp ?? 3)}</text>` : ''}`; }
      }
      return s + '</svg>';
    }
    // an agarose gel: lanes[i] = { label, bands: [{bp, w (0..1), smear?}] }, ladder bp list in lane 0 if given
    function gelSVG(lanes, o = {}) {
      const n = lanes.length, lw = 56, W = 40 + n * lw, H = o.h ?? 260, top = 34, bot = H - 16;
      const y = bp => top + 8 + (bot - top - 16) * (1 - (Math.log10(bp) - Math.log10(o.minBp ?? 100)) / (Math.log10(o.maxBp ?? 3000) - Math.log10(o.minBp ?? 100)));
      let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${Math.max(W * 1.3, 380)}px;display:block"><defs><filter id="gelGlow"><feGaussianBlur stdDeviation="1.4"/></filter><linearGradient id="smearG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047" stop-opacity=".04"/><stop offset=".22" stop-color="#fde047" stop-opacity=".3"/><stop offset=".62" stop-color="#fde047" stop-opacity=".52"/><stop offset=".88" stop-color="#fde047" stop-opacity=".22"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></linearGradient><filter id="smearBlur" x="-50%" y="-10%" width="200%" height="120%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>
        <rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="#0b0f1a"/><rect x="14" y="${top - 6}" width="${W - 28}" height="${bot - top + 8}" fill="#111a2e" stroke="#1e293b"/>`;
      lanes.forEach((L, i) => {
        const x = 20 + i * lw + 4;
        s += `<text x="${x + lw / 2 - 4}" y="18" font-size="9" fill="#cbd5e1" text-anchor="middle">${L.label}</text><rect x="${x + 4}" y="${top - 4}" width="${lw - 16}" height="5" fill="#020617"/>`;
        // smear is given as [smallest bp, largest bp]; y runs the other way, so take the span
        if (L.smear) { const ya = Math.min(y(L.smear[0]), y(L.smear[1])), yb = Math.max(y(L.smear[0]), y(L.smear[1])); s += `<rect x="${x + 5}" y="${ya}" width="${lw - 18}" height="${yb - ya}" fill="url(#smearG)" filter="url(#smearBlur)" opacity="${L.smearW ?? 0.8}"/>`; }
        (L.bands || []).forEach(b => { s += `<rect x="${x + 5}" y="${y(b.bp) - 2}" width="${lw - 18}" height="4" rx="1.5" fill="#fde047" opacity="${clamp(b.w, 0.08, 1)}" filter="url(#gelGlow)"/>${L.ladder ? `<text x="${x - 2}" y="${y(b.bp) + 3}" font-size="7.5" fill="#94a3b8" text-anchor="end">${b.bp}</text>` : ''}`; });
      });
      return s + '</svg>';
    }
    // a microscope field with cells; cells: [{x, y, r, kind}] in 0..1 units; kind -> draw(kind)
    function fieldSVG(cells, draw, o = {}) {
      const D = o.d ?? 300;
      let s = `<svg viewBox="0 0 ${D} ${D}" style="width:100%;max-width:${D * 1.15}px;display:block"><defs><radialGradient id="fieldBg" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="${o.bg ?? '#fdf8ff'}"/><stop offset=".85" stop-color="${o.bg2 ?? '#ede4f4'}"/><stop offset="1" stop-color="#1e1b2e"/></radialGradient><clipPath id="fieldClip"><circle cx="${D / 2}" cy="${D / 2}" r="${D / 2 - 6}"/></clipPath></defs>
        <rect width="${D}" height="${D}" fill="#0f0b18"/><circle cx="${D / 2}" cy="${D / 2}" r="${D / 2 - 6}" fill="url(#fieldBg)"/><g clip-path="url(#fieldClip)">`;
      cells.forEach(c => { s += draw(c, c.x * D, c.y * D, c.r * D); });
      return s + `</g><circle cx="${D / 2}" cy="${D / 2}" r="${D / 2 - 6}" fill="none" stroke="#0f0b18" stroke-width="6"/>${o.label ? `<text x="${D / 2}" y="${D - 10}" font-size="10" fill="#e9d5ff" text-anchor="middle">${o.label}</text>` : ''}</svg>`;
    }
    // non-overlapping random points in a circle (0..1 units), for microscope fields
    function scatterCells(n, rMin = 0.035, rMax = 0.05, seedTries = 4000) {
      const out = []; let tries = 0;
      while (out.length < n && tries++ < seedTries) {
        const r = rMin + Math.random() * (rMax - rMin), x = 0.08 + Math.random() * 0.84, y = 0.08 + Math.random() * 0.84;
        if (Math.hypot(x - 0.5, y - 0.5) > 0.44 - r) continue;
        if (out.some(c => Math.hypot(c.x - x, c.y - y) < c.r + r + 0.008)) continue;
        out.push({ x, y, r });
      }
      return out;
    }
