// Robot mode: drive an EV3 along the tape. Every checkpoint opens a chapter.
import { $, $$, DPR, hasFinePointer, fitCanvas, onFrame, prefersReducedMotion } from './utils.js';
import { drawRobot } from './robot-sprite.js';
import { CHAPTERS } from './data/chapters.js';

const START = 320;
const CHECKPOINTS = [900, 1950, 3000, 4050, 5100, 6150, 7200];
const GAP = { from: 3440, to: 3600 }; // missing tape, like on our real track
const FINISH = 7650;
const TAPE_END = FINISH + 40;         // the tape stops just past the finish line
const SENSOR = 55;                    // the colour sensor sits ahead of the centre
const SPEED = 520, GAP_SPEED = 140;   // pixels per second
const COLOUR = { floor: '#070b16', grid: 'rgba(111,143,224,.07)', tape: '#ECE7DF', paper: '#F2EEE8', muted: '#A8A39C', blue: '#1b3a8a' };
const WAVE = { period: 520, amp: 0.15 };  // the tape curves gently, like the design
const MONO = '"Geist Mono",monospace';

const canvas = $('#robot-canvas');
const c = canvas.getContext('2d');
const card = $('#chapter-card'), finishCard = $('#finish');

const robot = { x: START, speed: 0, heading: 0, treads: 0 };
const input = { back: false, forward: false };
let seen = new Set();
let openChapter = -1;
let finished = false;
// the end of the run plays out on its own, like our real robot:
// drive over the line, lose the tape, scan left and right for it, then give up and stop
let ending = null;                  // null, or { stage: 'drive' | 'scan' | 'stop', t }
let time = 0;
let running = false;

/* ---------- Interface ---------- */

function updateProgress() {
  $('#progress-count').textContent = `${seen.size} of ${CHAPTERS.length} checkpoints`;
  $('#progress-bar').style.width = `${(seen.size / CHAPTERS.length) * 100}%`;
}

function showChapter(i) {
  const ch = CHAPTERS[i];
  card.innerHTML = `
    <span class="mono" style="color:${ch.colour}">${String(i + 1).padStart(2, '0')} · ${ch.when}</span>
    <h3 class="serif">${ch.title}</h3>
    <p>${ch.text}</p>`;
  card.scrollTop = 0;
  card.classList.add('on');
}

function reset() {
  Object.assign(robot, { x: START, speed: 0, heading: 0, treads: 0 });
  seen = new Set();
  openChapter = -1;
  finished = false;
  ending = null;
  finishCard.classList.remove('on');
  finishCard.inert = true;
  card.classList.remove('on');
  updateProgress();
}

function updateHud(checkpoint, inGap) {
  $('#hud-speed').textContent = `${(Math.abs(robot.speed) / 1000).toFixed(2)} m/s`;
  $('#hud-distance').textContent = `${((robot.x - START) / 1000).toFixed(1)} m`;
  $('#hud-gyro').textContent = `${Math.round(robot.heading - slope(robot.x)) || 0}°`;
  $('#hud-color').textContent = checkpoint >= 0 ? CHAPTERS[checkpoint].colourName : inGap ? 'None' : 'White';
  $('#hud-chip').style.background = checkpoint >= 0 ? CHAPTERS[checkpoint].colour : inGap ? 'transparent' : COLOUR.tape;
  $('#lost').classList.toggle('on', inGap && !finished);
}

/* ---------- Simulation ---------- */
function update(dt) {
  time += dt;
  const sensor = robot.x + SENSOR;
  const offTape = sensor > TAPE_END;
  const inGap = (sensor > GAP.from && sensor < GAP.to) || offTape;

  if (ending) {
    endRun(dt);
  } else {
    const direction = finished ? 0 : Number(input.forward) - Number(input.back);
    const target = direction * (inGap ? GAP_SPEED : SPEED);
    robot.speed += (target - robot.speed) * Math.min(1, dt * (direction ? 3 : 5));
    robot.x = Math.max(START, Math.min(FINISH - 80, robot.x + robot.speed * dt));
    // over the gap the robot swings side to side, the way ours looked for the line
    const sweep = inGap && Math.abs(robot.speed) > 5 ? Math.sin(time * 7) * 16 : 0;
    robot.heading += (sweep - robot.heading) * Math.min(1, dt * 8);
  }
  robot.treads += robot.speed * dt * 0.5;

  const checkpoint = CHECKPOINTS.findIndex((x) => Math.abs(robot.x + SENSOR - x) < 24);
  if (checkpoint >= 0 && checkpoint !== openChapter) {
    openChapter = checkpoint;
    seen.add(checkpoint);
    updateProgress();
    showChapter(checkpoint);
  }
  if (openChapter >= 0 && Math.abs(robot.x + SENSOR - CHECKPOINTS[openChapter]) > 300) {
    card.classList.remove('on');
    openChapter = -1;
  }
  if (!finished && !ending && robot.x >= FINISH - 82 && seen.size === CHAPTERS.length) {
    ending = { stage: 'drive', t: 0 };
    card.classList.remove('on');
  }
  updateHud(checkpoint, inGap);
  return { checkpoint, inGap };
}

const SCAN_TIME = 2.6;  // seconds spent sweeping for the lost line

function endRun(dt) {
  ending.t += dt;
  if (ending.stage === 'drive') {
    // roll over the finish line at a steady pace until the sensor runs off the tape
    robot.speed += (GAP_SPEED * 1.6 - robot.speed) * Math.min(1, dt * 4);
    robot.x += robot.speed * dt;
    robot.heading += (0 - robot.heading) * Math.min(1, dt * 8);
    if (robot.x + SENSOR > TAPE_END + 18) ending = { stage: prefersReducedMotion ? 'stop' : 'scan', t: 0 };
  } else if (ending.stage === 'scan') {
    // stopped, turning on the spot: wider and wider sweeps, looking for black
    robot.speed += (0 - robot.speed) * Math.min(1, dt * 10);
    robot.x += robot.speed * dt;
    const reach = Math.min(1, ending.t / 1.2) * 34;
    robot.heading = Math.sin(ending.t * 4.2) * reach;
    if (ending.t > SCAN_TIME) ending = { stage: 'stop', t: 0 };
  } else {
    // nothing found: straighten up and stop
    robot.speed = 0;
    robot.heading += (0 - robot.heading) * Math.min(1, dt * 6);
    if (ending.t > (prefersReducedMotion ? 0 : 0.6) && !finished) {
      finished = true;
      finishCard.classList.add('on');
      finishCard.inert = false;
    }
  }
}

/* ---------- Drawing ---------- */
function label(text, x, y, { font = `500 11px ${MONO}`, fill = COLOUR.paper, align = 'center', base = 'top' } = {}) {
  c.font = font;
  c.fillStyle = fill;
  c.textAlign = align;
  c.textBaseline = base;
  c.fillText(text, x, y);
}

// the tape's height on screen at world position x, and its slope in degrees
let tapeY = () => 0;
let tapeAmp = 100;
const slope = (x) => Math.atan(tapeAmp / WAVE.period * Math.cos(x / WAVE.period)) * 180 / Math.PI;

function drawFloor(W, H, camera) {
  c.fillStyle = COLOUR.floor;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = COLOUR.grid;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = -(camera % 72); x < W; x += 72) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); }
  for (let y = 0; y < H; y += 72) { c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); }
  c.stroke();
}

function tapePath(from, to, toScreen) {
  c.beginPath();
  for (let x = from; x <= to; x += 8) {
    if (x === from) c.moveTo(toScreen(x), tapeY(x)); else c.lineTo(toScreen(x), tapeY(x));
  }
  c.lineTo(toScreen(to), tapeY(to));
}

function drawTape(toScreen, W, camera) {
  const left = Math.max(0, camera - 40), right = Math.min(TAPE_END, camera + W + 40);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = 24;
  c.strokeStyle = COLOUR.tape;
  if (left < GAP.from) { tapePath(left, Math.min(GAP.from, right), toScreen); c.stroke(); }
  if (right > GAP.to) { tapePath(Math.max(GAP.to, left), right, toScreen); c.stroke(); }
  c.lineCap = 'butt';
  if (right > GAP.from && left < GAP.to) {
    c.setLineDash([6, 6]);
    c.lineWidth = 1;
    c.strokeStyle = COLOUR.muted;
    tapePath(GAP.from + 14, GAP.to - 14, toScreen);
    c.stroke();
    c.setLineDash([]);
    const mid = (GAP.from + GAP.to) / 2;
    label('GAP IN THE TAPE', toScreen(mid), tapeY(mid) + 26, { fill: COLOUR.muted });
  }
}

function drawCheckpoints(toScreen, W) {
  CHECKPOINTS.forEach((cx, i) => {
    const x = toScreen(cx), y = tapeY(cx);
    if (x < -80 || x > W + 80) return;
    c.fillStyle = COLOUR.blue;
    c.beginPath(); c.arc(x, y, 17, 0, 7); c.fill();
    c.lineWidth = seen.has(i) ? 3 : 2;
    c.strokeStyle = seen.has(i) ? CHAPTERS[i].colour : 'rgba(242,238,232,.35)';
    c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke();
    label(i + 1, x, y + 1, { font: `500 15px ${MONO}`, base: 'middle' });
    label(CHAPTERS[i].label.toUpperCase(), x, y + 40);
    if (seen.has(i)) label('READ', x, y + 57, { fill: COLOUR.muted });
  });
}

function drawFinishLine(x, y) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    c.fillStyle = (i + j) % 2 ? '#0A0A0A' : COLOUR.paper;
    c.fillRect(x + i * 8, y - 16 + j * 8, 8, 8);
  }
  label('ADA', x + 42, y - 14, { font: 'italic 400 26px "DM Serif Display",serif', align: 'left' });
}

function drawSpeedLines(x, y, angle) {
  const amount = Math.min(1, Math.abs(robot.speed) / 400);
  if (amount < 0.1) return;
  const sign = Math.sign(robot.speed);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  x = 0; y = 0;
  c.strokeStyle = `rgba(111,143,224,${0.5 * amount})`;
  c.lineWidth = 2;
  [[-22, 80], [0, 60], [22, 44]].forEach(([dy, length], i) => {
    const from = x - sign * (70 + i * 16);
    c.beginPath();
    c.moveTo(from, y + dy);
    c.lineTo(from - sign * length * amount, y + dy);
    c.stroke();
  });
  c.restore();
}

function draw({ checkpoint, inGap }) {
  const { width: W, height: H } = fitCanvas(canvas);
  if (!W) return;
  const phone = W <= 760;
  const base = H * (phone ? 0.34 : 0.5);
  tapeAmp = Math.min(H * WAVE.amp, phone ? 50 : 140);
  tapeY = (x) => base - tapeAmp * Math.sin(x / WAVE.period);
  const camera = Math.max(0, robot.x - W * (phone ? 0.3 : 0.38));
  const toScreen = (x) => x - camera;
  const y = tapeY(robot.x);
  const angle = (robot.heading - slope(robot.x)) * Math.PI / 180;

  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawFloor(W, H, camera);
  drawTape(toScreen, W, camera);
  if (robot.x < START + 200) {
    label(hasFinePointer ? 'HOLD → OR D TO DRIVE' : 'HOLD › TO DRIVE', toScreen(START), y + 60, { font: `500 13px ${MONO}` });
  }
  if (checkpoint >= 0) {
    const x = toScreen(CHECKPOINTS[checkpoint]), cy = tapeY(CHECKPOINTS[checkpoint]);
    const glow = c.createRadialGradient(x, cy, 0, x, cy, 90);
    glow.addColorStop(0, 'rgba(61,99,201,.55)');
    glow.addColorStop(1, 'rgba(61,99,201,0)');
    c.fillStyle = glow;
    c.fillRect(x - 90, cy - 90, 180, 180);
  }
  drawCheckpoints(toScreen, W);
  drawFinishLine(toScreen(FINISH), tapeY(FINISH));
  drawSpeedLines(toScreen(robot.x), y, angle);
  drawRobot(c, {
    x: toScreen(robot.x), y, scale: phone ? 0.8 : 1,
    angle, treads: robot.treads,
    sensor: checkpoint >= 0 ? CHAPTERS[checkpoint].colour : inGap ? '#555' : COLOUR.paper,
  });
}

/* ---------- Input ---------- */
const KEYS = {
  arrowleft: 'back', a: 'back', s: 'back',
  arrowright: 'forward', d: 'forward', w: 'forward',
};

addEventListener('keydown', (e) => {
  const action = KEYS[e.key.toLowerCase()];
  if (!running || !action || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  input[action] = true;
});
addEventListener('keyup', (e) => {
  const action = KEYS[e.key.toLowerCase()];
  if (action) input[action] = false;
});
addEventListener('blur', () => { input.back = input.forward = false; });

[['#drive-back', 'back'], ['#drive-forward', 'forward']].forEach(([selector, action]) => {
  const button = $(selector);
  const release = () => { input[action] = false; button.classList.remove('on'); };
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    input[action] = true;
    button.classList.add('on');
    button.setPointerCapture(e.pointerId);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => button.addEventListener(type, release));
  // keyboard users can hold Enter or Space on the buttons
  button.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input[action] = true; } });
  button.addEventListener('keyup', release);
});

$$('[data-restart]').forEach((button) => button.addEventListener('click', reset));

/* ---------- Public ---------- */
export function setRobotRunning(on) {
  running = on;
  input.back = input.forward = false;
}

reset();
onFrame((dt) => { if (running) draw(update(dt)); });
