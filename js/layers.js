// The "Layers" background: five soft wave layers in ink blue, drawn with WebGL.
// One fixed canvas sits behind the hero (Home) or the page header (About, Projects).
// Other sections have solid backgrounds, so the canvas only shows where the waves should.
import { $, prefersReducedMotion } from './utils.js';

const ACCENT = [7 / 255, 20 / 255, 51 / 255];   // Ink blue #071433
const LAYERS = 5;

const VERTEX = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

// R size, T time, M eased pointer (0..1), A accent, O per-layer drop (rise on load,
// sink on scroll), F wave height (1 = full, 0.3 = flattened)
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform vec3 A;uniform float O[${LAYERS}];uniform float F;
out vec4 o;
const vec3 B=vec3(.02,.031,.059);const vec3 C=vec3(.95,.91,.85);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 G(){float m=max(A.r,max(A.g,A.b));return A*(m<.45?.55/max(m,.01):1.2);}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 col=B+G()*.10*(p.y+.5);
  float aa=1.5/R.y;
  for(int i=0;i<${LAYERS};i++){
    float fi=float(i)/float(${LAYERS - 1});
    float base=.32-.62*fi;
    float x=p.x+(M.x-.5)*.07*(fi+.2);         // back layers move least with the pointer
    float py=(M.y-.5)*.035*(fi+.2);
    float w=sin(x*1.5*(1.+.2*fi)+T*.11*(1.+.3*fi)+fi*1.7)+.55*sin(x*3.45-T*.08+fi*3.1);
    float y=base+.07*w*F+py-O[i];
    float d=p.y-y;
    col*=1.-.6*exp(-max(d,0.)*14.)*step(0.,d);   // soft drop shadow above each edge
    float ins=smoothstep(aa,-aa,d);
    vec3 lc=mix(vec3(.02),G()*.8,.12+.6*fi)*(.5+.5*exp(d*3.5));
    lc+=mix(G(),C,.45)*.08*exp(d*26.);
    col=mix(col,lc,ins);
    col+=C*.04*exp(-pow(d/aa,2.))*.7;           // thin rim light
  }
  col+=(h(gl_FragCoord.xy+fract(T)*40.)-.5)*.02;
  col*=1.-.4*length(gl_FragCoord.xy/R-.5);
  o=vec4(col,1);
}`;

const canvas = $('#waves');
const gl = canvas?.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
const state = {
  rise: new Float32Array(LAYERS).fill(1.2),  // how far below its place each layer starts
  sink: 0,          // 0..1, set by the page while you scroll out of the hero
  flatten: 0,       // 0..1
  visible: true,
};
let riseStart = Infinity;
let mouse = [0.5, 0.5], eased = [0.5, 0.5], lastMove = -1e9;

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
  return shader;
}

let program, u;
if (gl) {
  program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  u = Object.fromEntries(['R', 'T', 'M', 'A', 'O', 'F'].map((k) => [k, gl.getUniformLocation(program, k)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
}

const DPR = Math.min(devicePixelRatio || 1, 1.5);
function resize() {
  if (!canvas) return;
  canvas.width = Math.round(innerWidth * DPR);
  canvas.height = Math.round(innerHeight * DPR);
  gl?.viewport(0, 0, canvas.width, canvas.height);
  if (prefersReducedMotion) draw(performance.now());
}

const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
const t0 = performance.now();

function draw(now) {
  if (!gl) return;
  const offsets = new Float32Array(LAYERS);
  for (let i = 0; i < LAYERS; i++) {
    // rise: back to front, 120 ms apart, 900 ms each
    const r = 1 - ease((now - riseStart - i * 120) / 900);
    // sink: front layers sink faster, so the front one becomes the next section's top edge
    offsets[i] = r * state.rise[i] + state.sink * (0.12 + 0.1 * i);
  }
  gl.uniform2f(u.R, canvas.width, canvas.height);
  gl.uniform1f(u.T, prefersReducedMotion ? 8 : (now - t0) / 1000);
  gl.uniform2f(u.M, eased[0], eased[1]);
  gl.uniform3fv(u.A, ACCENT);
  gl.uniform1fv(u.O, offsets);
  gl.uniform1f(u.F, 1 - 0.7 * state.flatten);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function loop(now) {
  if (now - lastMove > 3500) {
    // no pointer (or a phone): a slow automatic drift instead
    const t = now / 1000;
    mouse = [0.5 + 0.28 * Math.sin(t * 0.21), 0.5 + 0.2 * Math.sin(t * 0.17 + 1)];
  }
  eased = eased.map((v, i) => v + (mouse[i] - v) * 0.045);
  if (state.visible) draw(now);
  requestAnimationFrame(loop);
}

// Start the waves. delay is in ms; the layers rise from below after it.
export function startWaves(delay = 0) {
  if (!canvas) return;
  if (!gl) { canvas.style.background = 'linear-gradient(#05080f 30%,#0c2154)'; return; }
  resize();
  addEventListener('resize', resize);
  if (prefersReducedMotion) { state.rise.fill(0); riseStart = 0; draw(performance.now()); return; }
  riseStart = performance.now() + delay;
  addEventListener('pointermove', (e) => {
    mouse = [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    lastMove = performance.now();
  }, { passive: true });
  requestAnimationFrame(loop);
}

// Pages call this while you scroll out of the hero / header (progress 0..1).
export function setWaveScroll(progress) {
  state.sink = progress;
  state.flatten = progress;
  state.visible = progress < 1.2;
  if (prefersReducedMotion && gl) draw(performance.now());
}
