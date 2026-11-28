import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { S, ICE_GLSL, mulberry32 } from '../shared';

const SPILL_VERT = /* glsl */`
uniform float uTime;
uniform float uSpill;
uniform vec3 uMouth;
uniform vec2 uTilt;
uniform float uSize;
attribute vec3 aSeed;
attribute float aSpeed;
varying float vAlpha;
varying float vSeed;
void main() {
  float life = fract(uTime * 0.28 * aSpeed + aSeed.x * 7.13);
  float t = life * 1.35;
  float core = step(aSeed.z, 0.45);
  vec3 tiltDir = vec3(-uTilt.x, 0.0, -uTilt.y);
  float tl = length(tiltDir);
  vec3 horiz = tl > 0.01 ? tiltDir / max(tl, 0.001) : vec3(1.0, 0.0, 0.0);
  float spread = mix(0.42, 0.07, core);
  vec3 dir = normalize(
    horiz * (0.55 + tl * 1.2) +
    vec3((aSeed.x - 0.5) * spread, 0.55 + (1.0 - core) * aSeed.y * 0.5, (aSeed.y - 0.5) * spread)
  );
  float speed = mix(2.3, 4.3, core) + aSeed.y * 1.7;
  vec3 pos = uMouth + dir * speed * t;
  pos.y -= 5.4 * t * t;
  float ground = 0.14;
  float landed = step(pos.y, ground);
  pos.y = mix(pos.y, ground + 0.015 + aSeed.y * 0.04, landed);
  pos.x += landed * (aSeed.x - 0.5) * 0.7;
  pos.z += landed * (aSeed.y - 0.5) * 0.7;
  pos = mix(uMouth, pos, pow(uSpill, 0.65));
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float sz = uSize * mix(0.55, 0.95, core) * (0.5 + aSeed.z * 0.9);
  gl_PointSize = sz * (140.0 / -mv.z);
  vAlpha = uSpill * smoothstep(0.0, 0.05, life) * (1.0 - smoothstep(0.78, 1.0, life)) * mix(0.85, 1.0, core);
  vSeed = aSeed.z;
}
`;

// Ice-water droplets: fake sphere normal, cold sky env + frost rim.
const SPILL_FRAG = /* glsl */`
uniform vec3 uAccent;
varying float vAlpha;
varying float vSeed;
${ICE_GLSL}
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  vec3 n = normalize(vec3(c.x * 2.0, -c.y * 2.0, sqrt(max(0.0, 1.0 - 4.0 * d * d))));
  vec3 env = mix(vec3(0.03, 0.08, 0.15), vec3(0.88, 0.95, 1.0), smoothstep(-0.3, 0.7, n.y));
  float rim = pow(1.0 - n.z, 2.0);
  vec3 col = env * 0.8 + ice(n.x * 0.5 + vSeed) * rim * 0.6 + uAccent * 0.45 * (1.0 - n.y * 0.5);
  float a = smoothstep(0.5, 0.4, d) * vAlpha;
  gl_FragColor = vec4(col * 1.15, a);
}
`;

const FLY_VERT = /* glsl */`
uniform float uTime;
uniform float uFly;
attribute float aSeed;
varying float vAlpha;
varying float vSeed;
void main() {
  vec3 pos = position;
  pos.x += sin(uTime * 0.18 + aSeed * 20.0) * 1.6;
  pos.y += cos(uTime * 0.14 + aSeed * 14.0) * 0.9;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (30.0 + aSeed * 85.0) * (60.0 / -mv.z);
  vAlpha = uFly * (0.16 + aSeed * 0.2);
  vSeed = aSeed;
}
`;

const FLY_FRAG = /* glsl */`
uniform vec3 uAccent;
uniform float uTime;
varying float vAlpha;
varying float vSeed;
${ICE_GLSL}
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vAlpha;
  if (a < 0.004) discard;
  vec3 col = mix(ice(vSeed * 2.0 + uTime * 0.03), uAccent, 0.25);
  col = mix(col, vec3(1.0), smoothstep(0.25, 0.0, d) * 0.6);
  gl_FragColor = vec4(col * 1.2, a);
}
`;

export function SpillParticles() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const N = S.isMobile ? 500 : 1400;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const rand = mulberry32(99);
    const pos = new Float32Array(N * 3);
    const seed = new Float32Array(N * 3);
    const speed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      seed[i * 3] = rand();
      seed[i * 3 + 1] = rand();
      seed[i * 3 + 2] = rand();
      speed[i] = 0.6 + rand() * 0.9;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 30);
    return g;
  }, [N]);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpill: { value: 0 },
      uMouth: { value: new THREE.Vector3(0, 2.4, 0) },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uSize: { value: S.isMobile ? 7 : 9 },
      uAccent: { value: new THREE.Color('#7FD4FF') }
    }),
    []
  );

  useFrame(() => {
    const m = mat.current;
    if (!m) return;
    m.uniforms.uTime.value = S.time;
    m.uniforms.uSpill.value = S.spill;
    m.uniforms.uMouth.value.copy(S.mouthWorld);
    m.uniforms.uTilt.value.set(S.tilt.x * 2.2, S.tilt.y * 2.2);
    m.uniforms.uAccent.value.copy(S.accent);
  });

  return (
    <points data-ev-id="ev_a24c111aff" geometry={geo} frustumCulled={false}>
			<shaderMaterial data-ev-id="ev_ae6490e93b"
      ref={mat}
      vertexShader={SPILL_VERT}
      fragmentShader={SPILL_FRAG}
      uniforms={uniforms}
      transparent
      depthWrite={false} />
      
		</points>);

}

export function FlyDrops() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const N = S.isMobile ? 40 : 80;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const rand = mulberry32(55);
    const pos = new Float32Array(N * 3);
    const seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (rand() - 0.5) * 18;
      pos[i * 3 + 1] = rand() * 8;
      pos[i * 3 + 2] = -6 - rand() * 52;
      seed[i] = rand();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, -30), 60);
    return g;
  }, [N]);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uFly: { value: 0 }, uAccent: { value: new THREE.Color('#7FD4FF') } }),
    []
  );

  useFrame(() => {
    const m = mat.current;
    if (!m) return;
    const p = S.progress;
    const fly = THREE.MathUtils.smoothstep(p, 0.07, 0.12) * (1 - THREE.MathUtils.smoothstep(p, 0.19, 0.25));
    m.uniforms.uTime.value = S.time;
    m.uniforms.uFly.value = fly;
    m.uniforms.uAccent.value.copy(S.accent);
  });

  return (
    <points data-ev-id="ev_8570a34de3" geometry={geo} frustumCulled={false}>
			<shaderMaterial data-ev-id="ev_6011cff5e1"
      ref={mat}
      vertexShader={FLY_VERT}
      fragmentShader={FLY_FRAG}
      uniforms={uniforms}
      transparent
      depthWrite={false}
      blending={THREE.AdditiveBlending} />
      
		</points>);

}