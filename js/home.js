// Home: liquid name, portrait colour reveal, scroll story, project strip, robot teaser.
import { $, $$, DPR, prefersReducedMotion, fitCanvas, onFrame, HOVER_EFFECTS } from './utils.js';
import { hasGsap } from './common.js';
import { createLiquid } from './liquid.js';
import { drawRobot } from './robot-sprite.js';
import { CHAPTERS } from './data/chapters.js';

const { gsap, ScrollTrigger } = window;
const logoText = $('.logo-t');

/* ---------- Liquid name ---------- */
const nameCanvas = $('#name-canvas');
const NAME_PAD = 50; // room around the letters for the ripple
let nameEffect = null;
let nameBox = null;

try {
  nameEffect = createLiquid(nameCanvas, 'text', 110);
} catch {
  nameCanvas.style.display = 'none';
  $('.fallname').style.display = 'block';
}

function drawName() {
  if (!nameEffect) return;
  const vw = innerWidth, vh = innerHeight;
  const gutter = vw <= 760 ? 16 : Math.min(48, vw * 0.034);

  // measure at 100px, then scale to fit the screen
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '900 100px "Big Shoulders Display"';
  const widest = Math.max(measure.measureText('SATIAR').width, measure.measureText('SEIFI').width);
  const capHeight = measure.measureText('S').actualBoundingBoxAscent || 72;
  const size = Math.min(
    (vw - 2 * gutter) * (vw < 760 ? 0.92 : 0.76) / widest * 100,
    (vh - 190) / (capHeight * 2.1) * 100,
  );
  const cap = capHeight * size / 100, gap = cap * 0.1;
  const width = widest * size / 100 + NAME_PAD * 2;
  const height = cap * 2 + gap + NAME_PAD * 2;
  nameBox = { gutter, width, height, top: Math.max(100, (vh - height + 2 * NAME_PAD) / 2 - 10) - NAME_PAD };

  Object.assign(nameCanvas.style, {
    width: `${width}px`, height: `${height}px`,
    left: `${gutter - NAME_PAD}px`, top: `${nameBox.top}px`,
  });
  nameCanvas.width = Math.round(width * DPR);
  nameCanvas.height = Math.round(height * DPR);

  const text = document.createElement('canvas');
  text.width = nameCanvas.width;
  text.height = nameCanvas.height;
  const c = text.getContext('2d');
  c.scale(DPR, DPR);
  c.font = `900 ${size}px "Big Shoulders Display"`;
  c.fillStyle = '#fff';
  c.fillText('SATIAR', NAME_PAD, NAME_PAD + cap);
  c.fillText('SEIFI', NAME_PAD, NAME_PAD + cap * 2 + gap);
  nameEffect.setImage(0, text);
  nameEffect.ready = true;
}

// On scroll the giant name shrinks into the logo.
function animateName() {
  if (!nameEffect || prefersReducedMotion) return;
  gsap.set(logoText, { opacity: 0 });
  const logo = () => {
    const rect = logoText.getBoundingClientRect();
    return rect.width ? rect : $('.logo').getBoundingClientRect();
  };
  const scale = () => Math.max(0.04, logo().height * 2.3 / (nameBox.height - 2 * NAME_PAD));
  gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
  })
    .to('.hero-meta,.hero-cue,.hero-hint', { opacity: 0, duration: 0.15 }, 0)
    .to(nameCanvas, {
      scale,
      x: () => logo().left - (nameBox.gutter - NAME_PAD) - NAME_PAD * scale(),
      y: () => logo().top - logo().height * 0.55 - nameBox.top - NAME_PAD * scale(),
      ease: 'power2.inOut',
      duration: 1,
    }, 0)
    .to(nameCanvas, { opacity: 0, duration: 0.1 }, 0.9)
    .to(logoText, { opacity: 1, duration: 0.1 }, 0.9);
}

/* ---------- Portrait: grey at rest, colour under the cursor ---------- */
async function initPortrait() {
  const portrait = $('#portrait'), canvas = $('#portrait-canvas');
  if (!HOVER_EFFECTS) {
    // show the colour photo on its own
    canvas.remove();
    portrait.classList.add('static');
    return;
  }
  const images = [$('.g', portrait), $('.col', portrait)];
  try {
    await Promise.all(images.map((img) => img.decode()));
    const effect = createLiquid(canvas, 'photo', 95);
    images.forEach((img, slot) => effect.setImage(slot, img));
    const resize = () => { fitCanvas(canvas); effect.dirty = true; };
    new ResizeObserver(resize).observe(portrait);
    resize();
    effect.ready = true;
  } catch {
    // no WebGL: use a CSS mask that follows the cursor instead
    canvas.remove();
    portrait.classList.add('css');
    portrait.addEventListener('pointermove', (e) => {
      const rect = portrait.getBoundingClientRect();
      portrait.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      portrait.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  }
}

/* ---------- Story ---------- */
function renderStory() {
  $('#chapters').innerHTML = CHAPTERS.map((ch, i) => `
    <div class="chap${i === 0 ? ' on' : ''}">
      <h3><small>${ch.year}</small>${ch.title}</h3>
      <p>${ch.short}</p>
    </div>`).join('');
}

function showBeat(index) {
  $$('.chap').forEach((el, i) => el.classList.toggle('on', i === index));
  $('#year-label').textContent = CHAPTERS[index].title;
  const year = $('#year');
  if (year.textContent === CHAPTERS[index].year) return;
  year.innerHTML = `<span>${CHAPTERS[index].year}</span>`;
  year.classList.remove('flip');
  void year.offsetWidth; // restart the CSS animation
  year.classList.add('flip');
}

function animateStory() {
  const last = CHAPTERS.length - 1;
  ScrollTrigger.create({
    trigger: '#story', start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => showBeat(Math.min(last, Math.floor(st.progress * CHAPTERS.length))),
  });
}

/* ---------- Sideways project strip ---------- */
function animateStrip() {
  if (prefersReducedMotion || innerWidth <= 760) return;
  const track = $('#track');
  const distance = () => track.scrollWidth - innerWidth;
  gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: '#strip', start: 'top top', end: () => `+=${distance()}`,
      pin: true, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (st) => {
        $('#strip-count').textContent = `${Math.min(3, 1 + Math.floor(st.progress * 3.2))} / 3`;
        $('#strip-bar').style.width = `${33 + st.progress * 67}%`;
      },
    },
  });
}

/* ---------- Robot teaser ---------- */
const teaserCanvas = $('#teaser-canvas');
const teaser = teaserCanvas.getContext('2d');
let teaserTime = prefersReducedMotion ? 4 : 0;

function drawTeaser(dt) {
  const { width: W, height: H, top, bottom } = teaserCanvas.getBoundingClientRect();
  if (bottom < 0 || top > innerHeight) return;
  fitCanvas(teaserCanvas);
  teaser.setTransform(DPR, 0, 0, DPR, 0, 0);
  teaser.clearRect(0, 0, W, H);
  if (!prefersReducedMotion) teaserTime = (teaserTime + dt) % 10;

  const y = H * 0.55, x = -120 + (W + 240) * (teaserTime / 10);
  teaser.fillStyle = '#ECE7DF';
  teaser.fillRect(0, y - 13, W, 26);
  const size = W < 600 ? 30 : 54;
  CHAPTERS.forEach((_, i) => {
    const cx = W * (0.3 + i * 0.12);
    const passed = x + 50 > cx;
    teaser.fillStyle = passed ? '#7a0f0f' : '#550000';
    teaser.fillRect(cx - size / 2, y - size / 2, size, size);
    if (passed) {
      teaser.strokeStyle = '#F2EEE8';
      teaser.lineWidth = 1;
      teaser.strokeRect(cx - size / 2, y - size / 2, size, size);
    }
    teaser.fillStyle = '#F2EEE8';
    teaser.font = '500 18px "Geist Mono",monospace';
    teaser.textAlign = 'center';
    teaser.textBaseline = 'middle';
    teaser.fillText(i + 1, cx, y + 1);
  });
  drawRobot(teaser, { x, y, scale: W < 600 ? 0.8 : 1.25, treads: teaserTime * 90, sensor: '#b3261e' });
}

/* ---------- Start ---------- */
async function start() {
  renderStory();
  $('.hero-hint').hidden = !HOVER_EFFECTS;
  initPortrait();
  onFrame(drawTeaser);
  const font = document.fonts.load('900 100px "Big Shoulders Display"').catch(() => {});
  await Promise.race([font, new Promise((done) => setTimeout(done, 2500))]);
  drawName();
  if (!hasGsap) return;
  animateName();
  animateStory();
  animateStrip();
  ScrollTrigger.refresh();
  let timer, lastWidth = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(timer);
    // phones fire resize when the address bar hides; only a width change matters there
    timer = setTimeout(() => {
      if (innerWidth === lastWidth && innerWidth <= 760) return;
      lastWidth = innerWidth;
      drawName();
      ScrollTrigger.refresh();
    }, 150);
  });
}
start();
