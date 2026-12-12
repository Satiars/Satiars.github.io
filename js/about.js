// About: renders the chapters, fills the rail as you scroll, and switches between
// Read mode and Robot mode.
import { $, $$, store, prefersReducedMotion } from './utils.js';
import { scrollToElement, lenis } from './common.js';
import { startWaves, setWaveScroll } from './layers.js';
import { CHAPTERS } from './data/chapters.js';
import { setRobotRunning } from './robot.js';
import { initSweep } from './sweep.js';

const lede = $('#about-lede');
const LEDE = {
  read: lede.textContent,
  robot: 'Drive the robot along the tape. Each checkpoint it reads opens a chapter.',
};

/* ---------- Chapters and the rail ---------- */
const list = $('#chapters');
list.insertAdjacentHTML('beforeend', CHAPTERS.map((ch, i) => `
  <li class="ch" style="--c:${ch.colour}">
    <span class="n">${String(i + 1).padStart(2, '0')}</span>
    <span class="dot" aria-hidden="true"></span>
    <div data-rise>
      <span class="when">${ch.when}</span>
      <h3>${ch.title}</h3>
      <p>${ch.text}</p>
    </div>
  </li>`).join(''));

const rows = $$('.ch', list);
function updateRail() {
  // the rail fills up to the middle of the screen; each dot lights when the fill reaches it
  const box = list.getBoundingClientRect();
  const line = innerHeight * 0.6;
  const fill = Math.min(1, Math.max(0, (line - box.top) / box.height));
  list.style.setProperty('--fill', fill.toFixed(4));
  rows.forEach((row) => row.classList.toggle('lit', row.getBoundingClientRect().top < line));
}

/* ---------- Header waves ---------- */
const head = $('.phead');
function updateWaves() { setWaveScroll(scrollY / Math.max(1, head.offsetHeight)); }

addEventListener('scroll', () => { updateRail(); updateWaves(); }, { passive: true });
addEventListener('resize', updateRail);
(window.siteReady ?? Promise.resolve()).then(() => {
  startWaves(prefersReducedMotion ? 0 : 150);
  // the photo starts grey; the colour sweeps over it once the page has loaded
  initSweep($('.about-photo'), { delay: 700 });
});

/* ---------- Read mode / Robot mode ---------- */
function setMode(mode) {
  const robot = mode === 'robot';
  $('#read-mode').hidden = robot;
  $('#robot-mode').hidden = !robot;
  $$('.switch button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  lede.textContent = LEDE[mode];
  store.set('aboutMode', mode);
  setRobotRunning(robot);
  lenis?.resize();
  updateRail();
}

$$('[data-mode]').forEach((button) => button.addEventListener('click', () => {
  setMode(button.dataset.mode);
  if (button.closest('.readl, .fin')) scrollToElement($('#read-mode'));
  else if (button.dataset.mode === 'robot') scrollToElement($('#stage'), 0);
}));

// the page always opens on the game; about.html#read opens Read mode
setMode(location.hash === '#read' ? 'read' : 'robot');
if (location.hash === '#robot') scrollToElement($('#stage'), 0);
addEventListener('hashchange', () => {
  if (location.hash === '#robot') { setMode('robot'); scrollToElement($('#stage'), 0); }
  if (location.hash === '#read') setMode('read');
});
updateWaves();
