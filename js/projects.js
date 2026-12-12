// Projects: header waves and the stats that count up when they come into view.
import { $, $$, prefersReducedMotion } from './utils.js';
import { startWaves, setWaveScroll } from './layers.js';

const head = $('.phead');
const updateWaves = () => setWaveScroll(scrollY / Math.max(1, head.offsetHeight));
addEventListener('scroll', updateWaves, { passive: true });
(window.siteReady ?? Promise.resolve()).then(() => startWaves(prefersReducedMotion ? 0 : 150));
updateWaves();

// "2,547 / 2,550" counts up from 0 over about a second
function countUp(el) {
  const [a, b] = el.dataset.count.split('/').map(Number);
  const format = (n) => n.toLocaleString('en-US');
  const start = performance.now();
  (function step(now) {
    const t = Math.min(1, (now - start) / 1100);
    const e = 1 - Math.pow(1 - t, 3);
    el.textContent = `${format(Math.round(a * e))} / ${format(b)}`;
    if (t < 1) requestAnimationFrame(step);
  })(start);
}

if (!prefersReducedMotion) {
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    observer.unobserve(entry.target);
    countUp(entry.target);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((el) => observer.observe(el));
}
