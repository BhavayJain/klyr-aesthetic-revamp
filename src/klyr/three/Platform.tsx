import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { S, ICE_GLSL, mulberry32 } from '../shared';
import { BOTTLE_PROFILE } from './Bottle';
import { useKlyrStore } from '../store';

const CENTER: [number, number, number] = [0, 0, -478];

const VERT = /* glsl */`
uniform float uMorph;
uniform float uTime;
uniform float uSize;
uniform vec3 uPointer;
uniform float uForce;
uniform float uSwirl;
uniform float uRadius;
attribute vec3 aDrop;
attribute float aSeed;
varying float vTw;
varying float vSeed;
void main() {
  vec3 pos = mix(position, aDrop, uMorph);
  float amp = sin(uMorph * 3.14159);
  pos += vec3(
    sin(uTime * 0.8 + aSeed * 40.0),
    cos(uTime * 0.6 + aSeed * 31.0),
    sin(uTime * 0.7 + aSeed * 23.0)
  ) * amp * 0.5;
  pos.y += sin(uTime * 0.4 + aSeed * 10.0) * 0.04;
  // cursor field: particles scatter away from the pointer and swirl around it
  vec3 dp = pos - uPointer;
  float dist = length(dp);
  float fall = exp(-(dist * dist) / (uRadius * uRadius));
  vec3 dir = dist > 1e-4 ? dp / dist : vec3(0.0, 1.0, 0.0);
  float jitter = 0.75 + 0.5 * sin(uTime * 3.0 + aSeed * 57.0);
  pos += dir * fall * uForce * jitter;
  pos += cross(dir, vec3(0.0, 0.0, 1.0)) * fall * uSwirl * (0.6 + aSeed);
  pos.y += fall * uSwirl * 0.35 * sin(aSeed * 31.0);
  vTw = 0.55 + 0.45 * sin(uTime * 2.0 + aSeed * 80.0);
  vSeed = aSeed;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = uSize * (120.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */`
uniform vec3 uAccent;
uniform float uTime;
varying float vTw;
varying float vSeed;
${ICE_GLSL}
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.1, d) * vTw;
  if (a < 0.02) discard;
  vec3 col = mix(ice(vSeed * 1.5 + uTime * 0.03), uAccent, 0.3);
  col = mix(col, vec3(1.0), 0.25) * 1.45;
  gl_FragColor = vec4(col, a);
}
`;

function radiusAt(y: number) {
  for (let i = 0; i < BOTTLE_PROFILE.length - 1; i++) {
    const [r0, y0] = BOTTLE_PROFILE[i];
    const [r1, y1] = BOTTLE_PROFILE[i + 1];
    if (y >= y0 && y <= y1) {
      const t = (y - y0) / Math.max(y1 - y0, 1e-5);
      return r0 + (r1 - r0) * t;
    }
  }
  return 0.3;
}

function buildFigure(N: number) {
  const rand = mulberry32(77);
  const bottle = new Float32Array(N * 3);
  const drop = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const y = rand() * 2.6;
    const r = (y > 2.38 ? 0.3 : radiusAt(y)) * 1.45 * Math.sqrt(rand());
    const th = rand() * Math.PI * 2;
    bottle[i * 3] = Math.cos(th) * r;
    bottle[i * 3 + 1] = y * 1.45 + 0.3;
    bottle[i * 3 + 2] = Math.sin(th) * r;
    const t = rand();
    const rr = Math.sin(Math.PI * Math.pow(t, 0.75)) * 1.15 * (1 - t * 0.3) * Math.sqrt(rand());
    const th2 = rand() * Math.PI * 2;
    drop[i * 3] = Math.cos(th2) * rr;
    drop[i * 3 + 1] = 0.4 + t * 3.6;
    drop[i * 3 + 2] = Math.sin(th2) * rr;
    seed[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(bottle, 3));
  g.setAttribute('aDrop', new THREE.BufferAttribute(drop, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.4, 0), 8);
  return g;
}

const RING_HUES = ['#F4EEDF', '#E8C9A0', '#D9B24A', '#C88A52'];

export function Platform() {
  const group = useRef<THREE.Group>(null);
  const figureMat = useRef<THREE.ShaderMaterial>(null);
  const ringsRef = useRef<(THREE.Mesh | null)[]>([]);
  const halo = useRef<THREE.Mesh>(null);
  const accentLight = useRef<THREE.PointLight>(null);
  const hoverLock = useRef(0);
  const toggleFlavor = useKlyrStore((st) => st.toggleFlavor);
  const N = S.isMobile ? 2600 : 6000;
  const figGeo = useMemo(() => buildFigure(N), [N]);
  const rings = useMemo(() => [2.2, 4.4, 6.6, 8.8].map((r, i) => ({ r, tube: 0.08 + i * 0.012 })), []);
  const hues = useMemo(() => RING_HUES.map((h) => new THREE.Color(h)), []);
  const tmp = useMemo(() => new THREE.Color(), []);
  const uniforms = useMemo(
    () => ({
      uMorph: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: S.isMobile ? 2.6 : 3.2 },
      uAccent: { value: new THREE.Color('#7FD4FF') },
      uPointer: { value: new THREE.Vector3(0, 50, 0) },
      uForce: { value: 0 },
      uSwirl: { value: 0 },
      uRadius: { value: 1.7 }
    }),
    []
  );
  const field = useMemo(
    () => ({
      ray: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      plane: new THREE.Plane(),
      normal: new THREE.Vector3(),
      center: new THREE.Vector3(CENTER[0], CENTER[1] + 2.4, CENTER[2]),
      hit: new THREE.Vector3(),
      target: new THREE.Vector3(0, 50, 0),
      last: new THREE.Vector2(),
      energy: 0,
      active: false
    }),
    []
  );

  useFrame((state, dt) => {
    const vis = S.progress > 0.855;
    if (group.current) group.current.visible = vis;
    if (!vis) return;
    const t = S.time;

    // project the cursor onto a plane through the orb, facing the camera
    const f = field;
    f.ndc.set(S.mouse.x, -S.mouse.y);
    const moved = f.ndc.distanceTo(f.last);
    f.last.copy(f.ndc);
    if (moved > 0.0005) f.active = true;
    f.normal.subVectors(state.camera.position, f.center).normalize();
    f.plane.setFromNormalAndCoplanarPoint(f.normal, f.center);
    f.ray.setFromCamera(f.ndc, state.camera);
    if (f.active && f.ray.ray.intersectPlane(f.plane, f.hit)) {
      f.target.set(f.hit.x - CENTER[0], f.hit.y - CENTER[1], f.hit.z - CENTER[2]);
    }
    const u = uniforms;
    const k = 1 - Math.exp(-14 * dt);
    u.uPointer.value.lerp(f.target, k);
    // faster cursor motion = stronger burst, decaying smoothly
    f.energy = Math.min(3, f.energy + moved * 18);
    f.energy *= Math.exp(-2.2 * dt);
    const calm = S.reduced ? 0.4 : 1;
    u.uForce.value = THREE.MathUtils.damp(u.uForce.value, f.active ? (0.9 + f.energy * 1.1) * calm : 0, 6, dt);
    u.uSwirl.value = THREE.MathUtils.damp(u.uSwirl.value, f.active ? f.energy * 0.9 * calm : 0, 6, dt);

    if (figureMat.current) {
      figureMat.current.uniforms.uTime.value = t;
      figureMat.current.uniforms.uAccent.value.copy(S.accent);
      figureMat.current.uniforms.uMorph.value = S.reduced ? 0.4 : 0.5 + 0.5 * Math.sin(t * 0.3);
    }
    ringsRef.current.forEach((m, i) => {
      if (!m) return;
      const mat = m.material as THREE.MeshBasicMaterial;
      tmp.copy(hues[(i + Math.floor(t * 0.5)) % hues.length]).lerp(S.accent, 0.3).multiplyScalar(1.6);
      mat.color.lerp(tmp, 0.05);
      mat.opacity = 0.55 + 0.3 * Math.sin(t * 1.2 + i * 1.4);
    });
    if (halo.current) halo.current.rotation.z = t * 0.1;
    if (accentLight.current) accentLight.current.color.copy(S.accent);
  });

  const tryToggle = () => {
    const now = performance.now();
    if (now - hoverLock.current < 900) return;
    hoverLock.current = now;
    toggleFlavor();
  };

  return (
    <group data-ev-id="ev_8194cb3c03" ref={group} position={CENTER} visible={false}>
			<mesh data-ev-id="ev_6ff42c354b" position={[0, -0.6, 0]}>
				<cylinderGeometry data-ev-id="ev_098ed2d8e2" args={[17, 17.6, 1.2, 18]} />
				<meshPhysicalMaterial data-ev-id="ev_b48341cea7" color="#8A4A26" emissive="#2A1006" emissiveIntensity={0.4} metalness={0} roughness={0.35} clearcoat={0.8} envMapIntensity={1.2} />
			</mesh>
			{rings.map((r, i) =>
      <mesh data-ev-id="ev_8970a40702"
      key={i}
      ref={(el) => {
        ringsRef.current[i] = el;
      }}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.03 + i * 0.006, 0]}>
        
					<ringGeometry data-ev-id="ev_bb3366156d" args={[r.r, r.r + r.tube, 128]} />
					<meshBasicMaterial data-ev-id="ev_a0887f42e0" color={RING_HUES[i]} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
				</mesh>
      )}
			<mesh data-ev-id="ev_b14ec918bf" ref={halo} position={[0, 11, 0]} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry data-ev-id="ev_0d5ea426ff" args={[6, 0.18, 4, 24]} />
				<meshPhysicalMaterial data-ev-id="ev_bfafbac8a0"
        color="#D9B24A"
        metalness={1}
        roughness={0.25}
        clearcoat={1}
        emissive="#5A3A10"
        emissiveIntensity={0.6}
        envMapIntensity={2} />
        
			</mesh>
			<pointLight data-ev-id="ev_a82fbf6992" position={[0, 9.5, 0]} intensity={30} distance={42} color="#F4E4C8" />
			<pointLight data-ev-id="ev_113c7034e8" ref={accentLight} position={[0, 1.6, 0]} intensity={9} distance={14} color="#7FD4FF" />
			<points data-ev-id="ev_b2c0839d28" geometry={figGeo} frustumCulled={false}>
				<shaderMaterial data-ev-id="ev_09c68192b6"
        ref={figureMat}
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending} />
        
			</points>
			<mesh data-ev-id="ev_3173f9e20a"
      position={[0, 2.2, 0]}
      onPointerOver={(e) => {if (e.pointerType === 'mouse') tryToggle();}}
      onClick={tryToggle}
      onPointerOut={() => document.body.style.cursor = 'auto'}>
        
				<cylinderGeometry data-ev-id="ev_a50cc717f8" args={[2.4, 2.4, 5.4, 16]} />
				<meshBasicMaterial data-ev-id="ev_9a376cbc5a" transparent opacity={0} depthWrite={false} colorWrite={false} />
			</mesh>
		</group>);

}