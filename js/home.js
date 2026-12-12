// Home: the 3D name and load sequence, scrolling out of the hero, the project strip
// and the little robot in the teaser.
import { $, DPR, prefersReducedMotion, fitCanvas, onFrame } from './utils.js';
import { hasGsap } from './common.js';
import { startWaves, setWaveScroll } from './layers.js';
import { drawRobot } from './robot-sprite.js';
import { initSweep } from './sweep.js';
import { CHAPTERS } from './data/chapters.js';

const root = document.documentElement;
const name = $('#name'), brand = $('#brand'), hero = $('#hero');

/* ---------- Load sequence ----------
   0.4 s  letters rise out of a blur, 90 ms apart
   1.2 s  the name's blue depth extrudes
   1.8 s  the wave layers rise from below, back to front
   2.8 s  nav, meta and scroll cue fade in */
name.innerHTML = [...'Satiar'].map((ch, i) => `<span style="--d:${i * 90}ms">${ch}</span>`).join('');

// the 3D depth: 14 stacked shadows from a lifted ink blue down to near black
function depth(amount) {
  const lift = [0.106, 0.149, 0.278];       // Ink blue #071433, lifted a little
  const black = [0.04, 0.04, 0.04];
  const shadows = [];
  for (let i = 1; i <= 14; i++) {
    const t = Math.pow((i - 1) / 13, 1.1);
    const rgb = lift.map((v, k) => Math.round((v + (black[k] - v) * t) * 255)).join(',');
    shadows.push(`${(-i * 0.55 * amount).toFixed(2)}px ${(i * 0.8 * amount).toFixed(2)}px 0 rgb(${rgb})`);
  }
  shadows.push(`0 30px 60px rgba(0,0,0,${(0.55 * amount).toFixed(2)})`);
  name.style.textShadow = shadows.join(',');
}

const start = performance.now();
const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
let depthNow = -1;

// the intro waits for the loading ring (js/loader.js), so it never plays half-loaded
(window.siteReady ?? Promise.resolve()).then(() => {
  if (prefersReducedMotion) {
    name.classList.add('in');
    depth(1);
    root.classList.add('ui');
    startWaves(0);
  } else {
    setTimeout(() => name.classList.add('in'), 400);
    setTimeout(() => root.classList.add('ui'), 2800);
    startWaves(1800);
  }
});

/* ---------- Scrolling out of the hero ----------
   The name shrinks into the nav brand while the waves flatten and sink. */
let target = null;
function measure() {
  name.style.transform = 'none';
  // measured against the sticky stage, which sits at the top of the screen in the hero
  const n = name.getBoundingClientRect(), b = brand.getBoundingClientRect();
  const stageTop = name.parentElement.getBoundingClientRect().top;
  target = {
    dx: (b.left + b.width / 2) - (n.left + n.width / 2),
    dy: (b.top + b.height / 2) - (n.top - stageTop + n.height / 2),
    scale: parseFloat(getComputedStyle(brand).fontSize) / parseFloat(getComputedStyle(name).fontSize),
  };
}

let pointer = [0.5, 0.5], eased = [0.5, 0.5];
addEventListener('pointermove', (e) => { pointer = [e.clientX / innerWidth, e.clientY / innerHeight]; }, { passive: true });

function heroFrame() {
  if (!target) measure();
  const now = performance.now();
  const travel = hero.offsetHeight - innerHeight;
  const p = Math.min(Math.max(scrollY / travel, 0), 1);
  const e = 1 - Math.pow(1 - p, 3);
  setWaveScroll(scrollY / travel);

  // depth extrudes at 1.2 s, then thins out as the name shrinks
  const d = (prefersReducedMotion ? 1 : ease((now - start - 1200) / 700)) * (1 - e);
  if (Math.abs(d - depthNow) > 0.002) { depthNow = d; depth(d); }

  // a gentle tilt toward the pointer, gone once you scroll
  eased = eased.map((v, i) => v + (pointer[i] - v) * 0.045);
  const tilt = prefersReducedMotion ? 0 : 1 - e;
  const rx = (6 + (eased[1] - 0.5) * -8) * tilt, ry = (eased[0] - 0.5) * 10 * tilt;
  const s = 1 + (target.scale - 1) * e;
  name.style.transform = `translate(${target.dx * e}px,${target.dy * e}px) scale(${s}) rotateX(${rx}deg) rotateY(${ry}deg)`;

  const docked = p > 0.985;
  name.style.visibility = docked ? 'hidden' : '';
  brand.classList.toggle('on', docked);
  $('#meta').style.opacity = root.classList.contains('ui') ? String(1 - Math.min(1, p * 3)) : '';
  $('#cue').style.opacity = root.classList.contains('ui') ? String(1 - Math.min(1, p * 4)) : '';
}
addEventListener('resize', () => { target = null; });
(document.fonts?.ready ?? Promise.resolve()).then(() => { target = null; });
onFrame(heroFrame);

// portrait: grey at first; the colour sweeps over it 3 s after it scrolls into view
initSweep($('.portrait'), { delay: 3000, waitForView: true });

/* ---------- Project strip ----------
   On desktop the section pins and the cards slide sideways as you scroll. */
if (hasGsap && !prefersReducedMotion) {
  const { gsap, ScrollTrigger } = window;
  ScrollTrigger.matchMedia({
    // pin only where a card fits on screen; elsewhere the row scrolls by itself
    '(min-width: 901px) and (min-height: 700px)': () => {
      root.classList.add('pin');
      const track = $('#track');
      const distance = () => Math.max(0, track.scrollWidth - innerWidth);
      gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: '#strip', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });
      return () => root.classList.remove('pin');
    },
  });
}

/* ---------- Robot teaser ----------
   A small EV3 drives along a curved tape past seven numbered checkpoints. */
const teaser = $('#teaser-canvas');
const tc = teaser.getContext('2d');
let t = 0;

function curve(u, W, H) {
  // a smooth S-shaped path across the panel (u from 0 to 1)
  const x = W * (0.08 + 0.84 * u);
  const y = H * (0.52 - 0.3 * Math.sin(u * Math.PI * 1.6 - 0.3) * (0.6 + 0.4 * u));
  return [x, y];
}

function drawTeaser(dt) {
  const { width: W, height: H } = fitCanvas(teaser);
  if (!W) return;
  tc.setTransform(DPR, 0, 0, DPR, 0, 0);
  tc.clearRect(0, 0, W, H);

  // floor grid
  tc.strokeStyle = 'rgba(111,143,224,.07)';
  tc.lineWidth = 1;
  tc.beginPath();
  for (let x = 0; x < W; x += 32) { tc.moveTo(x + 0.5, 0); tc.lineTo(x + 0.5, H); }
  for (let y = 0; y < H; y += 32) { tc.moveTo(0, y + 0.5); tc.lineTo(W, y + 0.5); }
  tc.stroke();

  // tape
  tc.strokeStyle = '#ece7df';
  tc.lineWidth = Math.max(8, W * 0.022);
  tc.lineCap = 'round';
  tc.beginPath();
  for (let i = 0; i <= 120; i++) {
    const [x, y] = curve(i / 120, W, H);
    if (i) tc.lineTo(x, y); else tc.moveTo(x, y);
  }
  tc.stroke();

  // checkpoints in their tape colours
  CHAPTERS.forEach((ch, i) => {
    const [x, y] = curve((i + 0.5) / CHAPTERS.length, W, H);
    tc.fillStyle = '#1b3a8a';
    tc.beginPath(); tc.arc(x, y, 11, 0, 7); tc.fill();
    tc.strokeStyle = ch.colour; tc.lineWidth = 2;
    tc.beginPath(); tc.arc(x, y, 11, 0, 7); tc.stroke();
    tc.fillStyle = '#f2eee8';
    tc.font = '500 11px "Geist Mono",monospace';
    tc.textAlign = 'center'; tc.textBaseline = 'middle';
    tc.fillText(i + 1, x, y + 0.5);
  });

  // the robot loops along the tape
  if (!prefersReducedMotion) t = (t + dt * 0.06) % 1;
  const u = prefersReducedMotion ? 0.42 : t;
  const [x1, y1] = curve(u, W, H), [x2, y2] = curve(Math.min(1, u + 0.002), W, H);
  drawRobot(tc, { x: x1, y: y1, scale: Math.min(0.55, W / 1000), angle: Math.atan2(y2 - y1, x2 - x1), treads: t * 4000 });
}

let teaserVisible = false;
new IntersectionObserver(([entry]) => { teaserVisible = entry.isIntersecting; }).observe(teaser);
onFrame((dt) => { if (teaserVisible) drawTeaser(dt); });
