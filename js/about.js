// About: renders the chapters and switches between Read mode and Robot mode.
import { $, $$, store } from './utils.js';
import { scrollToElement, lenis } from './common.js';
import { CHAPTERS } from './data/chapters.js';
import { setRobotRunning } from './robot.js';

const lede = $('#about-lede');
const LEDE = {
  read: lede.textContent,
  robot: 'Drive the robot along the tape. Each checkpoint it reads opens a chapter.',
};

$('#chapters').innerHTML = CHAPTERS.map((ch, i) => `
  <section class="ch">
    <div class="rail"><div class="cp">${i + 1}</div><i></i></div>
    <div><span class="mono">${ch.when}</span><h2 class="disp">${ch.title}</h2></div>
    <p>${ch.text}</p>
  </section>`).join('');

function setMode(mode) {
  const robot = mode === 'robot';
  $('#read-mode').hidden = robot;
  $('#robot-mode').hidden = !robot;
  $$('.switch button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  lede.textContent = LEDE[mode];
  store.set('aboutMode', mode);
  setRobotRunning(robot);
  lenis?.resize();
  if (robot) scrollToElement($('#stage'));
}

$$('[data-mode]').forEach((button) => button.addEventListener('click', () => {
  setMode(button.dataset.mode);
  if (button.closest('.readl')) scrollToElement($('#read-mode'));
}));

// about.html#robot always opens the game; otherwise use the last choice
const saved = store.get('aboutMode') === 'robot' ? 'robot' : 'read';
setMode(location.hash === '#robot' ? 'robot' : saved);
addEventListener('hashchange', () => { if (location.hash === '#robot') setMode('robot'); });
