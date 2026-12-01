import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Noise, Vignette, ChromaticAberration } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { S, SKY_FRAG, SKY_VERT } from '../shared';
import { DROP_POSITIONS } from '../data';
import { Bottle } from './Bottle';
import { Bulb } from './Bulb';
import { Stars } from './Stars';
import { Spaceship } from './Spaceship';
import { Robot } from './Robot';
import { FlyDrops } from './Particles';
import { Ingredients } from './Ingredients';
import { Tunnel } from './Tunnel';
import { Platform } from './Platform';

type Key = {p: number;pos: number[];look: number[];};

const KEYS: Key[] = [
{ p: 0.0, pos: [0, 2.5, 10.8], look: [0, 2.1, 0] },
{ p: 0.1, pos: [0, 2.1, 6.2], look: [0, 1.5, -8] },
{ p: 0.22, pos: [0, 4.0, -44], look: DROP_POSITIONS[0] },
...DROP_POSITIONS.map((d, i) => ({
  p: 0.22 + (i + 0.5) * (0.6 / 7),
  pos: [d[0] * 0.3, d[1] + 0.9, d[2] + 14.5],
  look: d
})),
{ p: 0.82, pos: [0, 4.2, -352], look: [0, 4.0, -400] },
{ p: 0.9, pos: [0, 4.5, -457], look: [0, 3.2, -478] },
{ p: 1.0, pos: [0, 4.7, -458], look: [0, 3.0, -478] }];


const ENVS = [
{ until: 0.1, near: 30, far: 170, bg: new THREE.Color('#000000') },
{ until: 0.22, near: 14, far: 100, bg: new THREE.Color('#000000') },
{ until: 0.82, near: 24, far: 180, bg: new THREE.Color('#000000') },
{ until: 0.9, near: 12, far: 140, bg: new THREE.Color('#000000') },
{ until: 1.01, near: 24, far: 170, bg: new THREE.Color('#000000') }];


function sampleKeys(p: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].p < p) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1), 0, 1);
  outPos.set(
    a.pos[0] + (b.pos[0] - a.pos[0]) * t,
    a.pos[1] + (b.pos[1] - a.pos[1]) * t,
    a.pos[2] + (b.pos[2] - a.pos[2]) * t
  );
  outLook.set(
    a.look[0] + (b.look[0] - a.look[0]) * t,
    a.look[1] + (b.look[1] - a.look[1]) * t,
    a.look[2] + (b.look[2] - a.look[2]) * t
  );
}

// Dark studio: warm overhead key, soft side strips, near-black floor bounce.
function buildEnvScene() {
  const envScene = new THREE.Scene();
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    uniforms: {
      uFog: { value: new THREE.Color('#05060A') },
      uAccent: { value: new THREE.Color('#FFFFFF') },
      uTime: { value: 3 },
      uGain: { value: 1.8 },
      uRanges: { value: 0 }
    }
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), skyMat));
  const panels: [number, number, number, number, number, string][] = [
  [0, 7, -3, 12, 1.2, '#FFE6C4'],
  [-7, 5, 2, 1.2, 8, '#C9D4FF'],
  [7, 5, -1, 1.2, 8, '#E6D2FF'],
  [0, -4, 4, 10, 4, '#1A1410']];

  panels.forEach(([x, y, z, w, h, c]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.6), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  });
  return envScene;
}

export function Scene({ onOpenIngredient }: {onOpenIngredient: (slug: string) => void;}) {
  const { scene, gl, camera } = useThree();
  const pos = useRef(new THREE.Vector3(0, 2.7, 13.5));
  const look = useRef(new THREE.Vector3(0, 1.8, 0));
  const tPos = useMemo(() => new THREE.Vector3(), []);
  const tLook = useMemo(() => new THREE.Vector3(), []);
  const bg = useMemo(() => new THREE.Color('#000000'), []);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const fill1 = useRef<THREE.PointLight>(null);
  const fill2 = useRef<THREE.PointLight>(null);
  const caOffset = useMemo(() => new THREE.Vector2(0.0005, 0.0007), []);
  const camTmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    scene.fog = new THREE.Fog('#000000', 30, 170);
    scene.background = bg;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(buildEnvScene(), 0.02);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.texture.dispose();
      pmrem.dispose();
    };
  }, [scene, gl, bg]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);

    // responsive framing: on narrow / portrait screens widen the vertical FOV so the
    // horizontal composition (bottle, robot, spaceship, drops) stays the same as desktop
    const aspect = state.size.width / Math.max(1, state.size.height);
    S.aspect = aspect;
    const cam = camera as THREE.PerspectiveCamera;
    const REF = 1.3;
    const fov = aspect >= REF ? 42 : Math.min(66, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) * REF / aspect)));
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // very tall phones: once the lens hits its distortion cap, ease the camera back a little so
    // the bottle and KLYRO keep breathing room at the sides
    const halfH = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
    const dolly = Math.min(1.35, Math.max(1, Math.tan(THREE.MathUtils.degToRad(21)) * 0.95 / halfH));
    S.time += dt;
    S.accent.lerp(S.accentTarget, 1 - Math.exp(-3 * dt));

    const p = S.progress;
    sampleKeys(p, tPos, tLook);
    if (p < 0.1 && !S.reduced) {
      tPos.x += Math.sin(S.time * 0.18) * 0.35 + S.mouse.x * 0.45;
      tPos.y += Math.sin(S.time * 0.23) * 0.15 - S.mouse.y * 0.25;
    }
    const lambda = S.reduced ? 7 : 2.2;
    if (S.snapCamera) {
      // loop back: cut straight to the bottle instead of flying back through every ingredient
      S.snapCamera = false;
      pos.current.x = tPos.x;
      pos.current.y = tPos.y;
      pos.current.z = tPos.z;
      look.current.x = tLook.x;
      look.current.y = tLook.y;
      look.current.z = tLook.z;
    }
    pos.current.x = THREE.MathUtils.damp(pos.current.x, tPos.x, lambda, dt);
    pos.current.y = THREE.MathUtils.damp(pos.current.y, tPos.y, lambda, dt);
    pos.current.z = THREE.MathUtils.damp(pos.current.z, tPos.z, lambda, dt);
    look.current.x = THREE.MathUtils.damp(look.current.x, tLook.x, lambda, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, tLook.y, lambda, dt);
    look.current.z = THREE.MathUtils.damp(look.current.z, tLook.z, lambda, dt);
    // dolly fades out inside the tunnel so the camera never leaves the tube
    const inTunnel = THREE.MathUtils.smoothstep(p, 0.76, 0.8) * (1 - THREE.MathUtils.smoothstep(p, 0.86, 0.9));
    const dk = 1 + (dolly - 1) * (1 - inTunnel);
    camTmp.copy(pos.current).sub(look.current).multiplyScalar(dk).add(look.current);
    camera.position.copy(camTmp);
    camera.lookAt(look.current);

    const env = ENVS.find((e) => p < e.until) || ENVS[ENVS.length - 1];
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = THREE.MathUtils.damp(fog.near, env.near, 2.2, dt);
      fog.far = THREE.MathUtils.damp(fog.far, env.far, 2.2, dt);
    }
    bg.lerp(env.bg, 1 - Math.exp(-1.5 * dt));
    if (fog) fog.color.copy(bg);

    // everything is dark until the bulb is switched on
    const away = THREE.MathUtils.smoothstep(p, 0.04, 0.12);
    const k = S.lit * (0.45 + 0.55 * away);
    scene.environmentIntensity = 0.03 + 0.38 * S.lit;
    if (hemi.current) hemi.current.intensity = 0.22 * k;
    if (dir.current) dir.current.intensity = 0.5 * k;
    if (fill1.current) fill1.current.intensity = 1.6 * k;
    if (fill2.current) fill2.current.intensity = 1.3 * k;
  });

  return (
    <>
			<hemisphereLight data-ev-id="ev_c39685151e" ref={hemi} args={['#C8D2E6', '#120E0C', 0]} />
			<directionalLight data-ev-id="ev_4aca8b6650" ref={dir} position={[14, 30, 6]} intensity={0} color="#F4F6FF" />
			<pointLight data-ev-id="ev_7b294a5a97" ref={fill1} position={[-4, 4, 3]} intensity={0} distance={14} color="#C9D6FF" />
			<pointLight data-ev-id="ev_993883a8c5" ref={fill2} position={[4, 3.5, 2]} intensity={0} distance={14} color="#E6D8FF" />
			<Stars />
			<Spaceship />
			<Bulb />
			<Bottle />
			<Robot />
			<FlyDrops />
			<Ingredients onOpen={onOpenIngredient} />
			<Tunnel />
			<Platform />
			<EffectComposer multisampling={0}>
				<Bloom intensity={0.6} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur />
				<ChromaticAberration blendFunction={BlendFunction.NORMAL} offset={caOffset} radialModulation={false} modulationOffset={0} />
				<Noise opacity={0.035} />
				<Vignette offset={0.22} darkness={0.6} />
			</EffectComposer>
		</>);

}