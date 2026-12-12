// Behaviour every page needs: reveals, wave dividers, smooth scroll, the footer
// name and the page-change cover.
import { $, $$, prefersReducedMotion } from './utils.js';

const root = document.documentElement;
export const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
export let lenis = null;

// Headings marked [data-mask] rise line by line, so split them into lines first.
function splitLines(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
  const lines = [];
  let top = null;
  $$('.w', el).forEach((w) => {
    if (w.offsetTop !== top) { lines.push([]); top = w.offsetTop; }
    lines[lines.length - 1].push(w.textContent);
  });
  el.innerHTML = lines.map((line, i) =>
    `<span class="ln" aria-hidden="true"><span style="--d:${i * 80}ms">${line.join(' ')}</span></span>`).join('');
}

function initReveals() {
  $$('[data-mask]').forEach(splitLines);
  // siblings that rise together get an 80 ms stagger
  $$('[data-stagger]').forEach((group) =>
    [...group.children].forEach((child, i) => { child.dataset.rise = ''; child.style.setProperty('--d', `${i * 80}ms`); }));
  const targets = $$('[data-rise],[data-mask],.divider');
  if (prefersReducedMotion) { targets.forEach((el) => el.classList.add('in')); return; }
  // check on scroll rather than with an IntersectionObserver: content that starts
  // hidden (About's Read mode) or is added later still gets revealed
  // the list is read fresh each time, so content added by a page script is included
  const check = () => $$('[data-rise]:not(.in),[data-mask]:not(.in),.divider:not(.in)').forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.height && rect.top < innerHeight - 40) el.classList.add('in');  // skip hidden or below the fold
  });
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; check(); }); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  document.addEventListener('click', () => setTimeout(check, 50));  // e.g. switching About modes
  check();
}

function initSmoothScroll() {
  if (prefersReducedMotion || !window.Lenis) return;
  lenis = new window.Lenis({ lerp: 0.1 });
  if (hasGsap) {
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => lenis.raf(time * 1000));
    window.gsap.ticker.lagSmoothing(0);
  } else {
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(0);
  }
}

export function scrollToElement(el, offset = -96) {
  if (lenis) { lenis.scrollTo(el, { offset }); return; }
  const top = el.getBoundingClientRect().top + scrollY + offset;
  scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

function initAnchors() {
  $$('a[href^="#"]:not(.skip)').forEach((link) => link.addEventListener('click', (e) => {
    const target = $(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    history.pushState(null, '', link.getAttribute('href'));
    scrollToElement(target);
  }));
}

// The giant "Satiar" in the footer rises out of the waves as you reach the bottom.
function initFooterWord() {
  const word = $('.fword'), wrap = $('.fwrap');
  if (!word || !wrap) return;
  if (prefersReducedMotion) { word.style.setProperty('--rise', '0%'); return; }
  const update = () => {
    const rect = wrap.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight - rect.top) / rect.height));
    word.style.setProperty('--rise', `${(1 - progress) * 45}%`);
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

// Page change: the front waves rise to cover the screen, the next page loads,
// then they fall away. Only for links to the site's own pages.
function initPageCover() {
  const cover = $('.cover');
  if (!cover || prefersReducedMotion) return;
  if (sessionStorage.getItem('cover') === '1') {
    sessionStorage.removeItem('cover');
    cover.classList.add('out');
    // once it has fallen away, take it out of the way for good
    setTimeout(() => cover.classList.remove('out'), 800);
  }
  $$('a[href$=".html"],a[href*=".html#"]').forEach((link) => link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname) return;  // same page: let anchors work
    e.preventDefault();
    cover.classList.remove('out');
    cover.classList.add('up');
    try { sessionStorage.setItem('cover', '1'); } catch { /* ignore */ }
    setTimeout(() => { location.href = url.href; }, 460);
  }));
  // coming back with the browser's back button restores the old page: clear the cover
  addEventListener('pageshow', (e) => { if (e.persisted) cover.classList.remove('up', 'out'); });
}

if (hasGsap) window.gsap.registerPlugin(window.ScrollTrigger);
if (prefersReducedMotion || !hasGsap) root.classList.add('nomo');
initSmoothScroll();
initAnchors();
initFooterWord();
initPageCover();
// wait for the fonts (so line splitting measures the real heading widths) and for
// every page script to run (so content they add is included)
Promise.all([
  window.siteReady ?? Promise.resolve(),
  document.fonts?.ready ?? Promise.resolve(),
  new Promise((resolve) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', resolve) : resolve())),
]).then(initReveals);
