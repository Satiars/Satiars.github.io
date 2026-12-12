/* Loading screen.
   The page starts behind a black #loader screen (inline CSS in the head), so no
   text shows before we know how fast the connection is. If everything is ready
   within SHOW_AFTER ms the black screen just fades away. Otherwise, or straight
   away on a connection the browser reports as slow, the ring appears and fills as
   the fonts, scripts and photos arrive, then the screen fades out. window.siteReady resolves when the page may start its intro. */
(function () {
  var SHOW_AFTER = 350;   // ms before the ring is worth showing
  var GIVE_UP = 10000;    // never hold the page longer than this
  var loader = document.getElementById('loader');
  var arc = document.getElementById('loader-arc');
  var pct = document.getElementById('loader-pct');
  var LENGTH = 175.9;     // circumference of the r=28 circle
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var progress = 0, shown = 0, visible = false, finished = false, resolveReady;
  window.siteReady = new Promise(function (r) { resolveReady = r; });

  // each part adds its share once it has arrived
  function part(weight, promise) {
    promise.then(function () { progress += weight; if (progress > 0.999) done(); });
  }
  var domReady = new Promise(function (r) {
    if (document.readyState !== 'loading') r(); else document.addEventListener('DOMContentLoaded', r);
  });
  var pageLoaded = new Promise(function (r) {
    if (document.readyState === 'complete') r(); else addEventListener('load', r);
  });
  part(0.35, document.fonts ? document.fonts.ready : Promise.resolve());
  part(0.25, domReady);   // page scripts have run
  part(0.40, pageLoaded); // photos and everything else

  function showRing() {
    if (finished || visible) return;
    visible = true;
    loader.classList.add('show');
    requestAnimationFrame(draw);
  }
  var net = navigator.connection;
  var slowNet = net && (net.saveData || /(^|-)2g|3g/.test(net.effectiveType || ''));
  var showTimer = setTimeout(showRing, slowNet ? 0 : SHOW_AFTER);
  setTimeout(function () { progress = 1; done(); }, GIVE_UP);

  var last = 0;
  function draw(now) {
    // time-based easing, so the ring fills at the same speed at any frame rate
    var dt = last ? now - last : 16;
    last = now;
    shown += (progress - shown) * (reduce ? 1 : 1 - Math.exp(-dt / 130));
    if (progress >= 1 && shown > 0.98) shown = 1;
    arc.style.strokeDashoffset = (LENGTH * (1 - shown)).toFixed(1);
    pct.textContent = Math.round(shown * 100);
    if (shown < 1) requestAnimationFrame(draw);
    else hide();
  }

  function done() {
    if (finished) return;
    finished = true;
    if (!visible) { clearTimeout(showTimer); hide(); }
    // if the ring is showing, draw() finishes filling it and then calls hide()
  }

  function hide() {
    loader.classList.add('gone');
    resolveReady();
    setTimeout(function () { loader.remove(); }, reduce ? 0 : 500);
  }
})();
