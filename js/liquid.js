// The liquid cursor effect. A canvas holds two pictures (A and B); wherever the
// pointer has just been, a blob ripples A and bleeds B (or burgundy) through it.
import { DPR, onFrame, HOVER_EFFECTS } from './utils.js';

const TRAIL = 24; // how many recent pointer positions feed the shader
const LIFE = 1.5; // seconds before a blob fades out

const VERTEX = `
attribute vec2 p; varying vec2 vUv;
void main(){ vUv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform vec2 uRes;
uniform vec3 uP[${TRAIL}];   // x, y, remaining life
uniform float uR;            // blob radius in pixels
uniform int uMode;           // 0 = text (bleeds burgundy), 1 = photo (reveals B)
void main(){
  vec2 px = vUv*uRes, push = vec2(0.);
  float ink = 0.;
  for (int i=0; i<${TRAIL}; i++) {
    vec3 p = uP[i];
    if (p.z <= 0.) continue;
    vec2 d = px - p.xy;
    float len = length(d), age = 1. - p.z;
    float r = uR*(.8 + age*.5);
    float q = len/r, f = exp(-q*q);
    ink += f*p.z;
    push += d/max(len,1.)*f*p.z*sin(q*7. - age*9.)*uR*.035;
  }
  ink = smoothstep(.05,.9,clamp(ink,0.,1.));
  vec2 uv = clamp((px-push)/uRes,0.,1.);
  if (uMode == 0) {
    float a = texture2D(uA,uv).a;
    vec3 c = mix(vec3(.949,.933,.91),vec3(.62,.16,.16),ink*.75);
    gl_FragColor = vec4(c*a,a);
  } else {
    gl_FragColor = mix(texture2D(uA,uv),texture2D(uB,uv),ink);
  }
}`;

const effects = [];

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

// mode: 'text' or 'photo'. Throws when WebGL is missing, so callers can fall back.
export function createLiquid(canvas, mode, radius) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error('WebGL is not available');

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name) => gl.getUniformLocation(program, name);
  const uPoints = uniform('uP'), uRes = uniform('uRes'), uRadius = uniform('uR');
  gl.uniform1i(uniform('uMode'), mode === 'photo' ? 1 : 0);
  gl.uniform1i(uniform('uA'), 0);
  gl.uniform1i(uniform('uB'), 1);

  const textures = [0, 1].map((slot) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  });

  const data = new Float32Array(TRAIL * 3);
  let points = [];

  const effect = {
    ready: false,
    dirty: true,

    setImage(slot, source) {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, textures[slot]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      effect.dirty = true;
    },

    touch(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const margin = 30;
      if (!rect.width || clientX < rect.left - margin || clientX > rect.right + margin
        || clientY < rect.top - margin || clientY > rect.bottom + margin) return;
      const x = (clientX - rect.left) / rect.width * canvas.width;
      const y = (1 - (clientY - rect.top) / rect.height) * canvas.height;
      const last = points[points.length - 1];
      if (last && Math.hypot(last.x - x, last.y - y) < 5 * DPR && last.life > 0.85) return;
      points.push({ x, y, life: 1 });
      if (points.length > TRAIL) points.shift();
    },

    frame(dt) {
      if (!effect.ready || (!points.length && !effect.dirty)) return;
      points.forEach((p) => { p.life -= dt / LIFE; });
      points = points.filter((p) => p.life > 0);
      data.fill(0);
      points.forEach((p, i) => data.set([p.x, p.y, p.life], i * 3));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3fv(uPoints, data);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uRadius, radius * DPR);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // one extra draw after the last blob dies, so the picture ends clean
      effect.dirty = false;
    },
  };
  effects.push(effect);
  return effect;
}

if (HOVER_EFFECTS) addEventListener('pointermove', (e) => effects.forEach((fx) => fx.touch(e.clientX, e.clientY)), { passive: true });
onFrame((dt) => effects.forEach((fx) => fx.frame(dt)));
