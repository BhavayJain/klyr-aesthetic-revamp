import * as THREE from 'three';

// Mutable per-frame state shared between the DOM layer and the 3D scene.
export const S = {
	progress: 0,
	time: 0,
	dragging: false,
	forceSpill: false,
	spilling: false,
	tiltTarget: new THREE.Vector2(0, 0),
	tilt: new THREE.Vector2(0, 0),
	tiltVel: new THREE.Vector2(0, 0),
	spill: 0,
	mouthWorld: new THREE.Vector3(0, 2.4, 0),
	accent: new THREE.Color('#7FD4FF'),
	accentTarget: new THREE.Color('#7FD4FF'),
	mouse: new THREE.Vector2(0, 0),
	overlayOpen: false,
	reduced: false,
	isMobile: false,
	coarse: false,
	// viewport aspect (width / height), kept live for responsive framing
	aspect: 16 / 9,
	// pull-cord bulb
	litOn: false,
	litStart: 0,
	lit: 0,
	cordDrag: false,
	cordKick: 0,
	// set when the experience loops back to the start: camera jumps straight to the bottle
	snapCamera: false,
};

export function mulberry32(seed: number) {
	let a = seed >>> 0;
	return function () {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Full moon straight ahead of the camera path, low above the skyline.
export const MOON_DIR = new THREE.Vector3(0, 0.24, -1).normalize();
export const SUN_DIR = MOON_DIR;
const MOON_GLSL = `vec3(${MOON_DIR.x.toFixed(4)}, ${MOON_DIR.y.toFixed(4)}, ${MOON_DIR.z.toFixed(4)})`;

// Moonlit palette: lunar cream -> lamp amber -> cool night steel.
export const ICE_GLSL = /* glsl */ `
vec3 ice(float t) {
  t = fract(t);
  vec3 a = vec3(0.96, 0.93, 0.84);
  vec3 b = vec3(0.95, 0.64, 0.34);
  vec3 c = vec3(0.62, 0.69, 0.82);
  if (t < 0.33) return mix(a, b, t / 0.33);
  if (t < 0.66) return mix(b, c, (t - 0.33) / 0.33);
  return mix(c, a, (t - 0.66) / 0.34);
}
`;

export const NOISE_GLSL = /* glsl */ `
vec2 h2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float vn(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = h2(i).x;
  float b = h2(i + vec2(1.0, 0.0)).x;
  float c = h2(i + vec2(0.0, 1.0)).x;
  float d = h2(i + vec2(1.0, 1.0)).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float ridged(vec2 p) {
  float s = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(vn(p) * 2.0 - 1.0);
    s += n * n * amp;
    p *= 2.03;
    amp *= 0.5;
  }
  return s / 0.9375;
}
float crack(vec2 p) {
  vec2 n = floor(p);
  vec2 f = fract(p);
  float m1 = 8.0;
  float m2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 r = g + h2(n + g) - f;
      float d = dot(r, r);
      if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) { m2 = d; }
    }
  }
  return sqrt(m2) - sqrt(m1);
}
`;

// Night sky: near-black zenith, warm city haze at the horizon, moon glow, stars.
export const SKY_GLSL = /* glsl */ `
const vec3 MOON_DIR = ${MOON_GLSL};
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
vec3 skyColor(vec3 d, vec3 fogC, vec3 accent, float time) {
  float y = d.y;
  vec3 top = vec3(0.005, 0.008, 0.018);
  vec3 col = mix(fogC, top, pow(smoothstep(-0.02, 0.45, y), 0.55));
  float md = max(dot(d, MOON_DIR), 0.0);
  col += vec3(0.5, 0.55, 0.68) * pow(md, 30.0) * 0.22;
  col += vec3(0.7, 0.72, 0.8) * pow(md, 500.0) * 0.4;
  float st = hash3(floor(d * 260.0));
  float s = step(0.9972, st) * smoothstep(0.06, 0.35, y) * (0.65 + 0.35 * sin(time * 1.7 + st * 90.0));
  col += vec3(0.86, 0.88, 1.0) * s * 0.85 * (1.0 - smoothstep(0.985, 0.998, md));
  if (y < 0.0) col = fogC;
  return col;
}
`;

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Sky dome + city skyline with lit windows + a detailed full moon.
export const SKY_FRAG = /* glsl */ `
uniform vec3 uFog;
uniform vec3 uAccent;
uniform float uTime;
uniform float uGain;
uniform float uRanges;
varying vec3 vDir;
${NOISE_GLSL}
${SKY_GLSL}
float hs(float x) { return fract(sin(x * 91.345) * 47453.123); }
vec3 skyline(vec3 d, vec3 col) {
  float az = atan(d.x, d.z);
  for (int L = 0; L < 2; L++) {
    float fl = float(L);
    float scale = 70.0 - fl * 26.0;
    float x = az * scale + fl * 13.7;
    float id = floor(x);
    float cluster = vn(vec2(az * 3.0 + fl * 5.0, fl));
    float h = (0.005 + hs(id + fl * 100.0) * 0.02) * (0.35 + cluster * 1.5) * (1.0 + fl * 0.5);
    h += step(0.94, hs(id * 1.7 + 3.0 + fl)) * 0.022 * (1.0 + fl);
    if (d.y < h) {
      vec3 b = mix(vec3(0.018, 0.016, 0.02), vec3(0.007, 0.007, 0.01), fl);
      float cols = 4.0 + floor(hs(id + 7.0) * 4.0);
      float fx = fract(x) * cols;
      float fy = d.y * scale * 7.0;
      vec2 wid = vec2(floor(fx) + id * 13.0, floor(fy));
      vec2 wf = vec2(fract(fx), fract(fy));
      float win = step(0.28, wf.x) * step(wf.x, 0.72) * step(0.3, wf.y) * step(wf.y, 0.72);
      float lit = step(0.91 - fl * 0.03, h2(wid + fl * 31.0).x);
      float margin = step(0.06, fract(x)) * step(fract(x), 0.94) * step(d.y, h - 0.0015);
      vec3 wc = mix(vec3(0.95, 0.7, 0.36), vec3(0.9, 0.86, 0.72), h2(wid + 7.0).y);
      b += wc * win * lit * margin * (0.5 + fl * 0.4);
      col = mix(b, col, (1.0 - fl) * 0.35);
    }
  }
  return col;
}
vec3 moon(vec3 d, vec3 col) {
  float cosd = dot(d, MOON_DIR);
  if (cosd <= 0.0) return col;
  float r = 0.042;
  vec3 right = normalize(cross(MOON_DIR, vec3(0.0, 1.0, 0.0)));
  vec3 upv = cross(right, MOON_DIR);
  vec2 uv = vec2(dot(d, right), dot(d, upv)) / r;
  float rr = length(uv);
  col += vec3(0.55, 0.58, 0.68) * exp(-max(rr - 1.0, 0.0) * 1.4) * 0.12;
  col += vec3(0.4, 0.42, 0.5) * exp(-max(rr - 1.0, 0.0) * 0.22) * 0.04;
  if (rr < 1.02) {
    float z = sqrt(max(1.0 - rr * rr, 0.0));
    float maria = smoothstep(0.42, 0.72, vn(uv * 2.0 + 3.0) * 0.6 + vn(uv * 4.6 + 1.0) * 0.4);
    vec2 g = uv * 5.0;
    vec2 ci = floor(g);
    vec2 cf = fract(g) - 0.5;
    vec2 o = h2(ci) - 0.5;
    float cr = 0.14 + h2(ci + 4.0).x * 0.2;
    float cd = length(cf - o * 0.4);
    float has = step(0.45, h2(ci + 9.0).y);
    float crater = smoothstep(cr, cr * 0.7, cd) * has;
    float rim = smoothstep(cr * 0.75, cr, cd) * smoothstep(cr * 1.3, cr, cd) * has;
    vec3 mc = vec3(0.96, 0.94, 0.86);
    mc *= 1.0 - maria * 0.3 - crater * 0.14 + rim * 0.1;
    mc *= 0.9 + 0.1 * vn(uv * 18.0);
    mc *= mix(0.6, 1.0, pow(z, 0.45));
    col = mix(col, mc * 1.45, smoothstep(1.02, 0.97, rr));
  }
  return col;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 col = skyColor(d, uFog, uAccent, uTime);
  col = moon(d, col);
  if (uRanges > 0.5 && d.y < 0.1) col = skyline(d, col);
  gl_FragColor = vec4(col * uGain, 1.0);
}
`;
