// Behaviour every page needs: letter roll, custom cursor, wipe reveals, smooth scroll.
import { $, $$, prefersReducedMotion, hasFinePointer, HOVER_EFFECTS } from './utils.js';

const root = document.documentElement;
export const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
export let lenis = null;

// Split link text into letters so each one can roll on hover.
function initLetterRoll() {
  $$('[data-roll]').forEach((el) => {
    const text = el.textContent;
    const letters = [...text].map((char, i) =>
      `<span class="rl" style="--i:${i}">${char === ' ' ? '&nbsp;' : char}</span>`).join('');
    el.classList.add('roll');
    el.innerHTML = `<span class="sr">${text}</span><span aria-hidden="true">${letters}</span>`;
  });
}

function initCursor() {
  const cursor = $('.cur');
  if (!cursor || !hasFinePointer) return;
  root.classList.add('fine');
  let x = -99, y = -99, targetX = -99, targetY = -99;
  addEventListener('pointermove', (e) => {
    targetX = e.clientX;
    targetY = e.clientY;
    cursor.classList.toggle('big', Boolean(e.target.closest?.('[data-view]')));
  }, { passive: true });
  (function follow() {
    x += (targetX - x) * 0.25;
    y += (targetY - y) * 0.25;
    cursor.style.transform = `translate(${x}px,${y}px)`;
    requestAnimationFrame(follow);
  })();
}

// A burgundy bar slides over each [data-wipe] element, then uncovers it.
function playWipe(el) {
  const bar = $(':scope > .wb', el);
  const easing = 'cubic-bezier(.7,0,.2,1)';
  if (prefersReducedMotion) { el.classList.add('done'); return; }
  bar.animate(
    [{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'scaleX(1)', transformOrigin: 'left' }],
    { duration: 380, easing, fill: 'forwards' },
  ).onfinish = () => {
    el.classList.add('done');
    bar.animate(
      [{ transform: 'scaleX(1)', transformOrigin: 'right' }, { transform: 'scaleX(0)', transformOrigin: 'right' }],
      { duration: 420, easing, fill: 'forwards' },
    );
  };
}

function initWipes() {
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    observer.unobserve(entry.target);
    playWipe(entry.target);
  }), { threshold: 0.2 });

  $$('[data-wipe]').forEach((el) => {
    const content = document.createElement('span');
    const bar = document.createElement('span');
    content.className = 'wc';
    bar.className = 'wb';
    content.append(...el.childNodes);
    el.append(content, bar);
    el.classList.add('ready');
    observer.observe(el);
  });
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

export function scrollToElement(el, offset = -80) {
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

if (hasGsap) window.gsap.registerPlugin(window.ScrollTrigger);
if (prefersReducedMotion || !hasGsap) root.classList.add('nomo');
if (HOVER_EFFECTS) {
  initLetterRoll();
  initCursor();
}
initWipes();
initSmoothScroll();
initAnchors();
