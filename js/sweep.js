// Portrait colour sweep: a grey photo with a band of colour that passes over it
// once. It plays once on its own, then again every time the cursor moves onto it.
import { prefersReducedMotion } from './utils.js';

export function initSweep(figure, { delay = 0, waitForView = false } = {}) {
  if (!figure || prefersReducedMotion) return;
  const colour = figure.querySelector('.col');
  const play = () => {
    if (figure.classList.contains('play')) return;  // let a sweep finish first
    figure.classList.add('play');
  };
  colour.addEventListener('animationend', () => figure.classList.remove('play'));
  figure.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(); });

  const firstPlay = () => setTimeout(play, delay);
  if (!waitForView) { firstPlay(); return; }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    firstPlay();
  }, { threshold: 0.4 });
  observer.observe(figure);
}
