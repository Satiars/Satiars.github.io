// Robot mode: drive an EV3 along the tape. Every checkpoint opens a chapter.
import { $, $$, DPR, hasFinePointer, fitCanvas, onFrame } from './utils.js';
import { drawRobot } from './robot-sprite.js';
import { CHAPTERS } from './data/chapters.js';

const START = 320;
const CHECKPOINTS = [900, 2050, 3200, 4400, 5550, 6700];
const GAP = { from: 3720, to: 3880 }; // missing tape, like on our real track
const FINISH = 7150;
const SENSOR = 55;                    // the colour sensor sits ahead of the centre
const SPEED = 520, GAP_SPEED = 140;   // pixels per second
const COLOUR = { floor: '#151515', tape: '#ECE7DF', paper: '#F2EEE8', muted: '#A8A39C', mark: '#550000' };
const MONO = '"Geist Mono",monospace';

const canvas = $('#robot-canvas');
const c = canvas.getContext('2d');
const card = $('#chapter-card'), finishCard = $('#finish');

const robot = { x: START, speed: 0, heading: 0, treads: 0 };
const input = { back: false, forward: false };
let seen = new Set();
let openChapter = -1;
let finished = false;
let time = 0;
let running = false;

/* ---------- Interface ---------- */
$('#progress-boxes').innerHTML = CHAPTERS.map(() => '<i></i>').join('');

function updateProgress() {
  $('#progress-count').textContent = `${seen.size} / ${CHAPTERS.length}`;
  $$('#progress-boxes i').forEach((box, i) => box.classList.toggle('on', seen.has(i)));
}

function showChapter(i) {
  const ch = CHAPTERS[i];
  card.innerHTML = `
    <span class="mono"><em>${i + 1}</em>Checkpoint ${i + 1} of ${CHAPTERS.length} · ${ch.when}</span>
    <h3>${ch.title}</h3>
    <p>${ch.text}</p>`;
  card.scrollTop = 0;
  card.classList.add('on');
}

function reset() {
  Object.assign(robot, { x: START, speed: 0, heading: 0, treads: 0 });
  seen = new Set();
  openChapter = -1;
  finished = false;
  finishCard.classList.remove('on');
  finishCard.inert = true;
  card.classList.remove('on');
  updateProgress();
}

function updateHud(checkpoint, inGap) {
  $('#hud-speed').textContent = `${(Math.abs(robot.speed) / 1000).toFixed(2)} M/S`;
  $('#hud-distance').textContent = `${((robot.x - START) / 1000).toFixed(1)} M`;
  $('#hud-gyro').textContent = `${Math.round(robot.heading) || 0}°`;
  $('#hud-color').textContent = checkpoint >= 0 ? `CP ${checkpoint + 1}` : inGap ? 'NONE' : 'TAPE';
  $('#hud-chip').style.background = checkpoint >= 0 ? COLOUR.mark : inGap ? 'transparent' : COLOUR.tape;
  $('#lost').classList.toggle('on', inGap);
}

/* ---------- Simulation ---------- */
function update(dt) {
  time += dt;
  const sensor = robot.x + SENSOR;
  const inGap = sensor > GAP.from && sensor < GAP.to;
  const direction = finished ? 0 : Number(input.forward) - Number(input.back);
  const target = direction * (inGap ? GAP_SPEED : SPEED);

  robot.speed += (target - robot.speed) * Math.min(1, dt * (direction ? 3 : 5));
  robot.x = Math.max(START, Math.min(FINISH - 80, robot.x + robot.speed * dt));
  robot.treads += robot.speed * dt * 0.5;

  // over the gap the robot swings side to side, the way ours looked for the line
  const sweep = inGap && Math.abs(robot.speed) > 5 ? Math.sin(time * 7) * 16 : 0;
  robot.heading += (sweep - robot.heading) * Math.min(1, dt * 8);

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
  if (!finished && robot.x >= FINISH - 82 && seen.size === CHAPTERS.length) {
    finished = true;
    card.classList.remove('on');
    finishCard.classList.add('on');
    finishCard.inert = false;
  }
  updateHud(checkpoint, inGap);
  return { checkpoint, inGap };
}

/* ---------- Drawing ---------- */
function label(text, x, y, { font = `500 11px ${MONO}`, fill = COLOUR.paper, align = 'center', base = 'top' } = {}) {
  c.font = font;
  c.fillStyle = fill;
  c.textAlign = align;
  c.textBaseline = base;
  c.fillText(text, x, y);
}

function drawFloor(W, H, camera) {
  c.fillStyle = COLOUR.floor;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(242,238,232,.045)';
  c.lineWidth = 1;
  c.beginPath();
  for (let x = -(camera % 72); x < W; x += 72) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); }
  for (let y = 0; y < H; y += 72) { c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); }
  c.stroke();
}

function drawTape(toScreen, y) {
  c.fillStyle = COLOUR.tape;
  c.fillRect(toScreen(0), y - 12, GAP.from, 24);
  c.fillRect(toScreen(GAP.to), y - 12, FINISH + 40 - GAP.to, 24);
  c.setLineDash([6, 5]);
  c.strokeStyle = COLOUR.muted;
  c.strokeRect(toScreen(GAP.from) + 0.5, y - 12.5, GAP.to - GAP.from, 25);
  c.setLineDash([]);
  label('GAP IN THE TAPE', toScreen((GAP.from + GAP.to) / 2), y + 26, { fill: COLOUR.muted });
}

function drawCheckpoints(toScreen, y, W) {
  CHECKPOINTS.forEach((cx, i) => {
    const x = toScreen(cx);
    if (x < -80 || x > W + 80) return;
    c.fillStyle = COLOUR.mark;
    c.fillRect(x - 22, y - 22, 44, 44);
    c.strokeStyle = seen.has(i) ? COLOUR.paper : 'rgba(242,238,232,.25)';
    c.strokeRect(x - 22.5, y - 22.5, 45, 45);
    label(i + 1, x, y + 1, { font: `500 17px ${MONO}`, base: 'middle' });
    label(CHAPTERS[i].label.toUpperCase(), x, y + 34);
    if (seen.has(i)) label('READ', x, y + 52, { fill: COLOUR.muted });
  });
}

function drawFinishLine(x, y) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    c.fillStyle = (i + j) % 2 ? '#0A0A0A' : COLOUR.paper;
    c.fillRect(x + i * 8, y - 16 + j * 8, 8, 8);
  }
  label('ADA', x + 42, y - 10, { font: '800 22px "Big Shoulders Display",sans-serif', align: 'left' });
}

function drawSpeedLines(x, y) {
  const amount = Math.min(1, Math.abs(robot.speed) / 400);
  if (amount < 0.1) return;
  const sign = Math.sign(robot.speed);
  c.strokeStyle = `rgba(242,238,232,${0.4 * amount})`;
  c.lineWidth = 2;
  [[-22, 80], [0, 60], [22, 44]].forEach(([dy, length], i) => {
    const from = x - sign * (70 + i * 16);
    c.beginPath();
    c.moveTo(from, y + dy);
    c.lineTo(from - sign * length * amount, y + dy);
    c.stroke();
  });
}

function draw({ checkpoint, inGap }) {
  const { width: W, height: H } = fitCanvas(canvas);
  if (!W) return;
  const phone = W <= 760;
  const y = H * (phone ? 0.36 : 0.64);
  const camera = Math.max(0, robot.x - W * (phone ? 0.3 : 0.42));
  const toScreen = (x) => x - camera;

  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawFloor(W, H, camera);
  drawTape(toScreen, y);
  if (robot.x < START + 200) {
    label(hasFinePointer ? 'HOLD → OR D TO DRIVE' : 'HOLD › TO DRIVE', toScreen(START), y + 60, { font: `500 13px ${MONO}` });
  }
  if (checkpoint >= 0) {
    const x = toScreen(robot.x + SENSOR);
    const glow = c.createRadialGradient(x, y, 0, x, y, 80);
    glow.addColorStop(0, 'rgba(170,20,20,.55)');
    glow.addColorStop(1, 'rgba(170,20,20,0)');
    c.fillStyle = glow;
    c.fillRect(x - 80, y - 80, 160, 160);
  }
  drawCheckpoints(toScreen, y, W);
  drawFinishLine(toScreen(FINISH), y);
  drawSpeedLines(toScreen(robot.x), y);
  drawRobot(c, {
    x: toScreen(robot.x), y, scale: phone ? 0.85 : 1,
    angle: robot.heading * Math.PI / 180, treads: robot.treads,
    sensor: checkpoint >= 0 ? '#ff3b30' : inGap ? '#555' : COLOUR.paper,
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
