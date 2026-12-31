/* XPRISM: fit the experiment bench exactly to the screen on every device.
   - The bench always spans the full card width.
   - Its height is the room left in the viewport for the bench card (bench toolbar, step guide,
     scene, feedback bar) below any pinned bar (the AltVivo top bar). When the drawing at full
     width would be taller than that, the scene box gets that height instead: the drawing scales
     down to fit and the wall, tiles and bench top are extended sideways, so the box is still
     filled edge to edge, with no gaps and no overflow.
   - Opening the Experiment Bench tab scrolls the bench card up to just under the pinned bar.
   - Benches drawn in HTML rather than one SVG (exp 02) get --xb-fit-h as their height. */
(function () {
  var MIN = 240, GAP = 10;
  var SIDE_MIN = 250, SIDE_MAX = 340, SIDE_GAP = 8, DOCK_MAX = 230, FB_MIN = 58;   // the controls beside the drawing (see sideDock)
  var root = document.documentElement;

  function view() {
    var v = document.getElementById('viewExperiment');
    return v && !v.classList.contains('hidden') ? v : null;
  }
  function card(v) { return v.firstElementChild; }

  // height of bars pinned to the top of the viewport (sticky or fixed at top: 0)
  function pinnedTop() {
    var h = 0;
    var els = document.querySelectorAll('altvivo-topbar, header, .site-header, #subHeader, body > nav');
    for (var i = 0; i < els.length; i++) {
      var cs = getComputedStyle(els[i]);
      if ((cs.position === 'sticky' || cs.position === 'fixed') && (parseFloat(cs.top) || 0) <= 1 && cs.display !== 'none') {
        var r = els[i].getBoundingClientRect();
        if (r.height && r.height < window.innerHeight / 2) h = Math.max(h, (parseFloat(cs.top) || 0) + r.height);
      }
    }
    return h;
  }

  function viewportH() { return window.visualViewport ? window.visualViewport.height : window.innerHeight; }

  /* ---------- extend full-width backdrop shapes past the viewBox edges ---------- */
  function noTransformedAncestor(el, svg) {
    for (var p = el.parentNode; p && p !== svg; p = p.parentNode) {
      var t = p.nodeName.toLowerCase();
      if (t === 'defs' || t === 'pattern' || t === 'clippath' || t === 'mask' || t === 'symbol' || t === 'marker') return false;
      if (p.getAttribute && p.getAttribute('transform')) return false;
    }
    return true;
  }
  function extendBackdrop(svg, W, ext) {
    if (svg._xbExt === ext && !svg._xbDirty) return;
    svg._xbExt = ext; svg._xbDirty = false;
    var rects = svg.querySelectorAll('rect');
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (r._xb === undefined) {
        var x = parseFloat(r.getAttribute('x')) || 0, w = parseFloat(r.getAttribute('width'));
        r._xb = (!isNaN(w) && x <= 0.5 && x + w >= W - 0.5 && noTransformedAncestor(r, svg)) ? { x: x, w: w } : null;
      }
      if (r._xb) { r.setAttribute('x', r._xb.x - ext); r.setAttribute('width', r._xb.w + 2 * ext); }
    }
    var polys = svg.querySelectorAll('polygon');
    for (var j = 0; j < polys.length; j++) {
      var p = polys[j];
      if (p._xb === undefined) {
        var pts = (p.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number), xs = [];
        for (var k = 0; k < pts.length; k += 2) xs.push(pts[k]);
        var ok = pts.length >= 6 && pts.length % 2 === 0 && !pts.some(isNaN) && Math.min.apply(null, xs) <= 0.5 && Math.max.apply(null, xs) >= W - 0.5 && noTransformedAncestor(p, svg);
        p._xb = ok ? pts : null;
      }
      if (p._xb) {
        var out = [];
        for (var m = 0; m < p._xb.length; m += 2) {
          var px = p._xb[m];
          out.push((px <= 0.5 ? px - ext : px >= W - 0.5 ? px + ext : px) + ',' + p._xb[m + 1]);
        }
        p.setAttribute('points', out.join(' '));
      }
    }
  }

  /* ---------- trim the empty bench front (opt-in: <svg id="scene" data-trim="MIN_HEIGHT">) ----------
     Scenes drawn per station leave different amounts of empty bench below the equipment. The
     viewBox is cut to just below the lowest drawn item (never below data-trim, never past the
     original height), so the drawing scales up instead of showing an empty dark band. */
  function isBackdrop(e, W) {
    var t = e.tagName.toLowerCase();
    if (t === 'rect') {
      if (e._xb) return true;
      var x = parseFloat(e.getAttribute('x')) || 0, w = parseFloat(e.getAttribute('width'));
      return !isNaN(w) && x <= 0.5 && x + w >= W - 0.5;
    }
    return t === 'polygon' && !!e._xb;
  }
  function contentBottom(svg, W, full) {
    var sm = svg.getCTM(); if (!sm) return full;
    var inv = sm.inverse(), maxB = 0;
    var els = svg.querySelectorAll('rect, circle, ellipse, line, path, polygon, polyline, text, image, use, foreignObject, svg');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (isBackdrop(e, W) || e.closest('defs, clipPath, mask, pattern, symbol, marker')) continue;
      if (e.parentNode && e.parentNode.closest && e.parentNode.closest('svg') !== svg) continue;   // inside a nested svg: the nested svg counts
      var cs = e.ownerSVGElement && getComputedStyle(e);
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0')) continue;
      var b; try { b = e.getBBox(); } catch (x) { continue; }
      if (!b || (!b.width && !b.height)) continue;
      var m = e.getCTM(); if (!m) continue;
      var tm = inv.multiply(m), ys = [b.y, b.y + b.height];
      for (var a = 0; a < 2; a++) for (var c = 0; c < 2; c++) {
        var p = svg.createSVGPoint(); p.x = a ? b.x + b.width : b.x; p.y = ys[c];
        var y = p.matrixTransform(tm).y;
        if (y > maxB && y <= full + 2) maxB = y;
      }
    }
    return maxB;
  }
  function trimBottom(svg, vb) {
    var min = parseFloat(svg.getAttribute('data-trim'));
    if (isNaN(min)) return;
    if (svg._xbFullH === undefined) svg._xbFullH = vb.height;
    var now = Date.now();
    if (!svg._xbTrimDirty && svg._xbTrimmed) return;
    if (svg._xbTrimAt && now - svg._xbTrimAt < 400) { setTimeout(schedule, 420); return; }
    svg._xbTrimAt = now; svg._xbTrimDirty = false; svg._xbTrimmed = true;
    var full = svg._xbFullH;
    var h = Math.round(Math.min(full, Math.max(min, contentBottom(svg, vb.width, full) + 18)));
    if (Math.abs(h - vb.height) > 6 || (h === full && vb.height !== full)) svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.width + ' ' + h);
  }

  /* ---------- controls beside the drawing (opt-in: a [data-side-dock] element in the scene, "left" for the left side) ----------
     A drawing scaled to the screen's height leaves empty wall at its sides. The controls go there
     instead of under the bench, and the drawing takes the full height of the screen and the full
     width up to them. Where that would make it smaller than with the controls under it (DOCK_MAX
     high at most), they stay under it. The message bar keeps room for two lines (FB_MIN), so the
     drawing does not change size with the length of a message. On the left side the drawing stays
     centred, and data-side-free says how many of its own units are empty at its left edge. */
  function sideDock(svg, scene, room, natural, W, H, width) {
    var dock = scene && scene.querySelector('.xb-dock');
    if (!dock) return null;
    var fb = card(view()).querySelector('.xb-fb');
    var mark = svg.querySelector('[data-side-dock]'), left = !!mark && mark.getAttribute('data-side-dock') === 'left';
    var free = left ? parseFloat(mark.getAttribute('data-side-free')) || 0 : 0;
    // the tallest drawing that leaves the controls their least width
    var fits = Math.floor(left ? (width / 2 - SIDE_MIN - 2 * SIDE_GAP) * H / (W / 2 - free) : (width - SIDE_MIN - 2 * SIDE_GAP) * H / W);
    var h = Math.min(natural, fits, Math.max(room - (fb ? Math.max(FB_MIN, fb.getBoundingClientRect().height) : 0), MIN));
    var spare = width - h * W / H, half = spare / 2 + free * h / H - 2 * SIDE_GAP;
    var on = !!mark && fits >= Math.min(natural, room - DOCK_MAX);
    scene.classList.toggle('xb-side-dock', on);
    scene.classList.toggle('xb-side-left', on && left);
    if (!on) { svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); return null; }
    var shift = !left && half < SIDE_MIN;
    svg.setAttribute('preserveAspectRatio', shift ? 'xMinYMid meet' : 'xMidYMid meet');
    scene.style.setProperty('--xb-side-w', Math.floor(Math.min(SIDE_MAX, shift ? spare - 2 * SIDE_GAP : half)) + 'px');
    return { h: h, shift: shift };
  }

  /* ---------- sizing ---------- */
  function fitSvg(v, svg) {
    var vb = svg.viewBox && svg.viewBox.baseVal;
    if (!vb || !vb.width) return;
    trimBottom(svg, vb);
    var W = vb.width, H = vb.height;
    var c = card(v), cr = c.getBoundingClientRect(), s = svg.getBoundingClientRect();
    if (!s.width) return;
    var bench = svg.closest('#benchArea') || svg.closest('.xb-scene');
    var below = 0, fb = 0;
    if (bench) {
      var b = bench.getBoundingClientRect();
      below = Math.max(0, b.bottom - s.bottom);
      var next = bench.nextElementSibling;
      if (next && next.classList.contains('xb-fb')) fb = next.getBoundingClientRect().height;
      below += fb;
    }
    var natural = s.width * H / W;
    var room = Math.floor(viewportH() - pinnedTop() - (s.top - cr.top) - GAP);
    var side = sideDock(svg, svg.closest('.xb-scene'), room, natural, W, H, s.width);
    if (side) {
      svg.style.setProperty('--xb-scene-h', Math.round(side.h) + 'px');
      extendBackdrop(svg, W, Math.ceil((s.width * H / side.h - W) / (side.shift ? 1 : 2)) + 4);
      return;
    }
    if (bench) below = Math.max(0, bench.getBoundingClientRect().bottom - svg.getBoundingClientRect().bottom) + fb;
    var avail = Math.floor(viewportH() - pinnedTop() - (s.top - cr.top) - below - GAP);
    var h = avail >= natural ? natural : Math.max(avail, Math.min(natural, MIN));
    if (h >= natural - 0.5) {
      svg.style.removeProperty('--xb-scene-h');
      extendBackdrop(svg, W, 0);
    } else {
      svg.style.setProperty('--xb-scene-h', Math.round(h) + 'px');
      // user units of empty space on each side once the drawing is scaled to the box height
      var ext = Math.ceil((s.width * H / h - W) / 2) + 4;
      extendBackdrop(svg, W, ext);
    }
  }

  function fitHtmlBench(v, bench) {
    var cr = card(v).getBoundingClientRect(), b = bench.getBoundingClientRect();
    var h = Math.max(MIN, Math.floor(viewportH() - pinnedTop() - (b.top - cr.top) - GAP));
    root.style.setProperty('--xb-fit-h', h + 'px');
  }

  function fit() {
    var v = view(); if (!v) return;
    var svg = v.querySelector('svg#scene');
    if (svg) fitSvg(v, svg);
    else { var bench = v.querySelector('#benchArea'); if (bench) fitHtmlBench(v, bench); }
  }

  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    setTimeout(function () { queued = false; fit(); }, 30);
  }

  // bring the whole bench card into view, just under the pinned bar
  function reveal() {
    setTimeout(function () {
      fit();
      var v = view(); if (!v) return;
      var r = card(v).getBoundingClientRect(), top = pinnedTop();
      if (r.top < top - 1 || r.bottom > viewportH() + 1) window.scrollTo(0, window.scrollY + r.top - top - 6);
    }, 60);
  }

  /* ---------- the step's controls (the #ctx card) sit in the dark band under the bench drawing ----------
     so what you do next is next to what you do it to, not in the panels below the bench */
  function dockControls(v) {
    var ctx = document.getElementById('ctx'), scene = v.querySelector('.xb-scene');
    if (!ctx || !scene) return;
    var c = ctx.closest('.xb-card');
    if (!c || scene.contains(c)) return;
    var dock = document.createElement('div');
    dock.className = 'xb-dock';
    scene.appendChild(dock);
    dock.appendChild(c);
    // the controls take the place of the empty bench front: cut the drawing to just below its lowest item
    // keep the card's notes together, so on wide screens they can sit as one block beside the controls
    var group = function () {
      var notes = [], k;
      for (k = 0; k < ctx.children.length; k++) if (ctx.children[k].classList.contains('note')) notes.push(ctx.children[k]);
      if (!notes.length) return;
      var box = document.createElement('div');
      box.className = 'xb-notes';
      ctx.appendChild(box);
      for (k = 0; k < notes.length; k++) box.appendChild(notes[k]);
    };
    group();
    if (window.MutationObserver) new MutationObserver(group).observe(ctx, { childList: true });
    var svg = scene.querySelector('svg#scene');
    if (svg && !svg.hasAttribute('data-trim')) svg.setAttribute('data-trim', '300');
  }

  function start() {
    var v = document.getElementById('viewExperiment');
    if (!v) return;
    dockControls(v);
    fit();
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', schedule);
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(v, { attributes: true, attributeFilter: ['class'] });
      var svg = v.querySelector('svg#scene');
      // scenes redrawn by script (station changes): extend any newly drawn backdrop too
      if (svg) new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) if (list[i].addedNodes.length) { svg._xbDirty = true; svg._xbTrimDirty = true; schedule(); return; }
      }).observe(svg, { childList: true, subtree: true });
    }
    // the toolbar / step guide above the scene can wrap onto more lines when their contents change
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(schedule), c = card(v);
      ro.observe(c);
      var s = v.querySelector('svg#scene, #benchArea');
      var bench = s && (s.closest('#benchArea') || s.closest('.xb-scene') || s);
      if (bench && bench.parentElement === c) for (var el = c.firstElementChild; el && el !== bench; el = el.nextElementSibling) ro.observe(el);
    }
    var tab = document.getElementById('tabExperiment');
    if (tab) tab.addEventListener('click', reveal);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', schedule);
})();
