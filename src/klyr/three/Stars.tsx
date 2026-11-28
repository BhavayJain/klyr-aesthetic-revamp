import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { S, mulberry32 } from '../shared';

const PALETTE = ['#FFFFFF', '#FFFFFF', '#DCE8FF', '#BFD6FF', '#FFF1D6'];

const VERT = /* glsl */ `
attribute vec3 aSeed;
attribute vec3 aColor;
attribute float aSize;
uniform float uTime;
uniform float uLit;
uniform float uPix;
varying vec3 vColor;
varying float vAlpha;
varying float vRays;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float d = -mv.z;
  float tw = 0.5 + 0.5 * sin(uTime * (0.6 + aSeed.x * 2.2) + aSeed.y * 40.0);
  tw = 0.18 + 0.82 * pow(tw, 2.5);
  gl_PointSize = clamp(aSize * uPix * (300.0 / max(d, 0.1)) * (0.75 + tw * 0.5), 1.5, 48.0);
  vAlpha = tw * smoothstep(1.0, 5.0, d) * (1.0 - smoothstep(110.0, 160.0, d)) * (0.55 + 0.45 * uLit);
  vColor = aColor;
  vRays = step(0.82, aSeed.z);
}
`;

const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vRays;
void main(){
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r = length(uv);
  if (r > 1.0) discard;
  float core = pow(max(0.0, 1.0 - r), 5.0) * 1.4 + exp(-r * r * 40.0);
  float rays = (max(0.0, 1.0 - abs(uv.x) * 18.0) * (1.0 - abs(uv.y)) + max(0.0, 1.0 - abs(uv.y) * 18.0) * (1.0 - abs(uv.x))) * vRays;
  gl_FragColor = vec4(vColor * (core + rays * 0.6) * vAlpha, 1.0);
}
`;

/** Sparse twinkling starfield along the whole camera path. */
export function Stars() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const dpr = useThree((st) => st.viewport.dpr);
  const N = S.isMobile ? 80 : 150;

  const geo = useMemo(() => {
    const rand = mulberry32(777);
    const pos = new Float32Array(N * 3);
    const seed = new Float32Array(N * 3);
    const color = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const hero = i < 30;
      pos[i * 3] = (rand() - 0.5) * (hero ? 60 : 80);
      pos[i * 3 + 1] = hero ? -2 + rand() * 24 : -8 + rand() * 30;
      pos[i * 3 + 2] = hero ? -12 - rand() * 40 : 10 - rand() * 520;
      seed[i * 3] = rand();
      seed[i * 3 + 1] = rand();
      seed[i * 3 + 2] = rand();
      c.set(PALETTE[Math.floor(rand() * PALETTE.length)]);
      color[i * 3] = c.r;
      color[i * 3 + 1] = c.g;
      color[i * 3 + 2] = c.b;
      size[i] = 0.18 + rand() * rand() * 0.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    return g;
  }, [N]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uLit: { value: 0 }, uPix: { value: 1 } }), []);

  useFrame(() => {
    const m = mat.current;
    if (!m) return;
    m.uniforms.uTime.value = S.reduced ? 1 : S.time;
    m.uniforms.uLit.value = S.lit;
    m.uniforms.uPix.value = dpr;
  });

  return (
    <points data-ev-id="ev_5a6b7c8d90" geometry={geo} frustumCulled={false}>
      <shaderMaterial data-ev-id="ev_6b7c8d9ea1"
      ref={mat}
      vertexShader={VERT}
      fragmentShader={FRAG}
      uniforms={uniforms}
      transparent
      depthWrite={false}
      blending={THREE.AdditiveBlending} />
    </points>);

}
