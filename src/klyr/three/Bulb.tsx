import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { S } from '../shared';

const SOCKET_Y = 5.25;
// switch-on blink pattern (one step every 0.1 s), then an eased warm-up
const FLICKER = [0.0, 0.9, 0.0, 0.0, 1, 0.08, 0.7, 0.0, 0.35, 1, 0.55, 1];

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,236,200,1)');
  g.addColorStop(0.18, 'rgba(255,200,130,0.55)');
  g.addColorStop(0.5, 'rgba(255,160,80,0.12)');
  g.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeFilament() {
  const pts: THREE.Vector3[] = [];
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const a = i * 0.95;
    pts.push(new THREE.Vector3(-0.12 + (i / n) * 0.24, Math.sin(a) * 0.028, Math.cos(a) * 0.028));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.0055, 6);
}

function makeWire(a: THREE.Vector3, b: THREE.Vector3) {
  return new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.004, 5);
}

const POOL_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`;
const POOL_FRAG = /* glsl */ `
uniform float uLit;
varying vec2 vUv;
void main(){
  float r = length(vUv - 0.5) * 2.0;
  float a = exp(-r * r * 9.0) * 0.28 + exp(-r * r * 2.5) * 0.06;
  gl_FragColor = vec4(vec3(1.0, 0.76, 0.48) * a * uLit, 1.0);
}
`;

/** Hanging Edison bulb. It blinks on by itself once the experience has loaded and reveals the bottle. */
export function Bulb() {
  const sway = useRef<THREE.Group>(null);
  const glass = useRef<THREE.MeshPhysicalMaterial>(null);
  const filMat = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.Sprite>(null);
  const point = useRef<THREE.PointLight>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const hint = useRef<THREE.PointLight>(null);
  const poolMat = useRef<THREE.ShaderMaterial>(null);

  const glowTex = useMemo(() => makeGlowTexture(), []);
  const filament = useMemo(() => makeFilament(), []);
  const wires = useMemo(
    () => [
    makeWire(new THREE.Vector3(-0.12, 0, 0), new THREE.Vector3(-0.05, 0.36, 0)),
    makeWire(new THREE.Vector3(0.12, 0, 0), new THREE.Vector3(0.05, 0.36, 0)),
    makeWire(new THREE.Vector3(0, -0.03, 0), new THREE.Vector3(0, 0.36, 0))],

    []
  );
  const filColor = useMemo(() => new THREE.Color('#FFB35C'), []);
  const poolUniforms = useMemo(() => ({ uLit: { value: 0 } }), []);

  useEffect(() => {
    const s = spot.current;
    if (s) {
      s.target.position.set(0, 0, 0);
      s.target.updateMatrixWorld();
    }
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);

    // light level with a real-bulb blink on switch-on
    if (S.litOn) {
      const t = S.time - S.litStart;
      if (!S.reduced && t < FLICKER.length * 0.1) S.lit = THREE.MathUtils.damp(S.lit, FLICKER[Math.min(FLICKER.length - 1, Math.floor(t / 0.1))], 18, dt);else
      S.lit = THREE.MathUtils.damp(S.lit, 1, 3, dt);
    } else {
      S.lit = THREE.MathUtils.damp(S.lit, 0, 4, dt);
    }
    const L = S.lit;

    if (sway.current && !S.reduced) {
      sway.current.rotation.z = Math.sin(S.time * 0.7) * 0.012;
      sway.current.rotation.x = Math.sin(S.time * 0.53) * 0.008;
    }

    if (glass.current) glass.current.emissiveIntensity = 0.05 + L * 0.45;
    if (filMat.current) filMat.current.color.copy(filColor).multiplyScalar(0.06 + L * 3.5);
    if (glow.current) {
      const s = 0.4 + L * 2.2;
      glow.current.scale.set(s, s, 1);
      (glow.current.material as THREE.SpriteMaterial).opacity = 0.05 + L * 0.55;
    }
    if (point.current) point.current.intensity = L * 11;
    if (spot.current) spot.current.intensity = L * 20;
    if (hint.current) hint.current.intensity = 2.2 * (1 - L);
    if (poolMat.current) poolMat.current.uniforms.uLit.value = L;
  });

  return (
    <group data-ev-id="ev_b7e1a0c4d2">
      {/* faint moon-blue rim so the bulb reads in the dark before it switches on */}
      <pointLight data-ev-id="ev_c3d9f81a20" ref={hint} position={[1.6, 6.4, 3.2]} intensity={2.2} distance={6} color="#8FA6FF" />

      <group data-ev-id="ev_d41f0b7e93" ref={sway} position={[0, SOCKET_Y, 0]}>
        {/* hanging thread */}
        <mesh data-ev-id="ev_e5a2c7d018" position={[0, 4.65, 0]}>
          <cylinderGeometry data-ev-id="ev_f6b3d8e129" args={[0.011, 0.011, 8.7, 8]} />
          <meshStandardMaterial data-ev-id="ev_a7c4e9f23a" color="#1A1A1A" roughness={0.8} />
        </mesh>
        {/* socket */}
        <mesh data-ev-id="ev_b8d5fa034b" position={[0, 0.2, 0]}>
          <cylinderGeometry data-ev-id="ev_c9e60b145c" args={[0.15, 0.17, 0.4, 40]} />
          <meshStandardMaterial data-ev-id="ev_daf71c256d" color="#B08A4A" metalness={1} roughness={0.32} />
        </mesh>
        <mesh data-ev-id="ev_eb082d367e" position={[0, 0.44, 0]}>
          <cylinderGeometry data-ev-id="ev_fc193e478f" args={[0.06, 0.12, 0.1, 24]} />
          <meshStandardMaterial data-ev-id="ev_0d2a4f5890" color="#8E6E38" metalness={1} roughness={0.4} />
        </mesh>
        {/* glass neck + globe */}
        <mesh data-ev-id="ev_416e839dc4" position={[0, -0.12, 0]}>
          <cylinderGeometry data-ev-id="ev_527f94aed5" args={[0.15, 0.2, 0.24, 40, 1, true]} />
          <meshPhysicalMaterial data-ev-id="ev_638a05bfe6" color="#FFFFFF" transparent opacity={0.2} roughness={0.04} clearcoat={1} emissive="#FFB766" emissiveIntensity={0.05} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh data-ev-id="ev_749b16c0f7" position={[0, -0.52, 0]}>
          <sphereGeometry data-ev-id="ev_85ac27d108" args={[0.38, 64, 48]} />
          <meshPhysicalMaterial data-ev-id="ev_96bd38e219"
          ref={glass}
          color="#FFFFFF"
          transparent
          opacity={0.2}
          roughness={0.03}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.03}
          ior={1.5}
          specularIntensity={1}
          emissive="#FFB766"
          emissiveIntensity={0.05}
          envMapIntensity={2}
          depthWrite={false} />
        </mesh>
        {/* filament + supports */}
        <group data-ev-id="ev_a7ce49f32a" position={[0, -0.5, 0]}>
          <mesh data-ev-id="ev_b8df5a043b" geometry={filament}>
            <meshBasicMaterial data-ev-id="ev_c9e06b154c" ref={filMat} color="#FFB35C" toneMapped={false} />
          </mesh>
          {wires.map((w, i) =>
          <mesh data-ev-id="ev_daf17c265d" key={i} geometry={w}>
              <meshStandardMaterial data-ev-id="ev_eb028d376e" color="#777777" metalness={1} roughness={0.3} />
            </mesh>
          )}
          <sprite data-ev-id="ev_fc139e487f" ref={glow} scale={[0.4, 0.4, 1]}>
            <spriteMaterial data-ev-id="ev_0d24af5980" map={glowTex} transparent opacity={0.05} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
          <pointLight data-ev-id="ev_1e35b06a91" ref={point} intensity={0} distance={24} decay={1.6} color="#FFD29A" />
          <spotLight data-ev-id="ev_2f46c17ba2" ref={spot} intensity={0} distance={14} angle={0.55} penumbra={1} decay={1.4} color="#FFDDB0" />
        </group>
      </group>

      {/* warm light pool on the floor under the bottle */}
      <mesh data-ev-id="ev_daf17c7d6d" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry data-ev-id="ev_eb028d8e7e" args={[16, 16]} />
        <shaderMaterial data-ev-id="ev_fc139e9f8f" ref={poolMat} vertexShader={POOL_VERT} fragmentShader={POOL_FRAG} uniforms={poolUniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>);

}
