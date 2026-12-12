/* Loading ring.
   Runs as a plain script straight after the #loader markup, so it starts before
   anything else. If the page is ready within SHOW_AFTER ms nobody sees it. On a
   slow network the ring appears and fills as the fonts, scripts and photos arrive,
   then fades out. window.siteReady resolves when the page may start its intro. */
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

  var showTimer = setTimeout(function () {
    if (finished) return;
    visible = true;
    loader.classList.add('show');
    requestAnimationFrame(draw);
  }, SHOW_AFTER);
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
    if (!visible) { clearTimeout(showTimer); loader.remove(); resolveReady(); }
    // if the ring is showing, draw() finishes filling it and then calls hide()
  }

  function hide() {
    loader.classList.add('gone');
    resolveReady();
    setTimeout(function () { loader.remove(); }, reduce ? 0 : 700);
  }
})();
