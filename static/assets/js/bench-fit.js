/* XPRISM: fit the experiment bench to the screen on every device.
   SVG scenes always fill the bench width (theme.css). Benches drawn in HTML (exp 02) take their
   height from --xb-fit-h, which this sets.
   This measures what sits above the scene (site header, view tabs, bench toolbar) and directly
   below it inside the bench (feedback bar, chart strip), so toolbar + scene + feedback all fit in
   the viewport without scrolling. Without this script theme.css falls back to a fixed estimate. */
(function () {
  var MIN = 240, GAP = 12;
  var root = document.documentElement;

  function parts() {
    var view = document.getElementById('viewExperiment');
    if (!view || view.classList.contains('hidden')) return null;
    var svg = view.querySelector('svg#scene');
    // SVG scenes fill the full width (theme.css); only HTML-drawn benches (exp 02) are sized by height
    var scene = svg ? null : view.querySelector('#benchArea');
    if (!scene) return null;
    var bench = null;
    return { scene: scene, bench: bench };
  }

  function fit() {
    var p = parts(); if (!p) return;
    var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var s = p.scene.getBoundingClientRect();
    if (!s.width) return;
    var above = s.top + window.scrollY;
    var below = 0;
    if (p.bench) {
      var b = p.bench.getBoundingClientRect();
      below = Math.max(0, b.bottom - s.bottom);
      // xb layouts: the feedback bar sits right after the scene box
      var next = p.bench.nextElementSibling;
      if (next && next.classList.contains('xb-fb')) below += next.getBoundingClientRect().height;
    }
    var h = Math.max(MIN, Math.floor(vh - above - below - GAP));
    root.style.setProperty('--xb-fit-h', h + 'px');
  }

  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; fit(); });
  }

  function start() {
    fit();
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    var view = document.getElementById('viewExperiment');
    if (view && window.MutationObserver) new MutationObserver(schedule).observe(view, { attributes: true, attributeFilter: ['class'] });
    // the toolbar / step guide above the scene can wrap onto more lines when their contents change
    var bench = view && !view.querySelector('svg#scene') && view.querySelector('#benchArea');
    if (bench && window.ResizeObserver) {
      var ro = new ResizeObserver(schedule);
      for (var el = bench.parentElement.firstElementChild; el && el !== bench; el = el.nextElementSibling) ro.observe(el);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', schedule);
})();
