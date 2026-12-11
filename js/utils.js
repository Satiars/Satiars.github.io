// Small helpers shared by every module.
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hasFinePointer = matchMedia('(pointer: fine)').matches;
// Cursor effects (liquid name, portrait colour reveal, letter roll, custom cursor).
// Switched off for now; set to true to bring them back.
export const HOVER_EFFECTS = false;

export const DPR = Math.min(devicePixelRatio || 1, 2);

// localStorage can throw in private windows, so wrap it.
export const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
};

// Match a canvas's pixel size to its CSS size. Returns the CSS rectangle.
export function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.round(rect.width * DPR), h = Math.round(rect.height * DPR);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return rect;
}

// Call fn(dt) every frame, with dt in seconds (capped so a hidden tab doesn't jump).
export function onFrame(fn) {
  let last = performance.now();
  requestAnimationFrame(function loop(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    fn(dt);
    requestAnimationFrame(loop);
  });
}
