import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { S } from '../shared';

const HULL: [number, number][] = [
[0.0001, 1.62],
[0.07, 1.55],
[0.16, 1.4],
[0.26, 1.15],
[0.34, 0.8],
[0.37, 0.4],
[0.37, 0.05],
[0.34, -0.3],
[0.28, -0.52],
[0.22, -0.6]];


function makeFin() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.25);
  s.lineTo(0.42, -0.25);
  s.lineTo(0.46, -0.62);
  s.lineTo(0.18, -0.44);
  s.lineTo(0, -0.42);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  g.translate(0, 0, -0.0175);
  return g;
}

/** Small retro rocket drifting on the left side of the opening scene. */
export function Spaceship() {
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const flameA = useRef<THREE.Mesh>(null);
  const flameB = useRef<THREE.Mesh>(null);
  const beacon = useRef<THREE.MeshBasicMaterial>(null);

  const hull = useMemo(() => new THREE.LatheGeometry(HULL.map(([r, y]) => new THREE.Vector2(r, y)), 64), []);
  const fin = useMemo(() => makeFin(), []);
  const beaconColor = useMemo(() => new THREE.Color('#FF3B3B'), []);

  useFrame(() => {
    const t = S.reduced ? 0 : S.time;
    if (root.current) {
      // pull the ship in towards the centre on portrait screens so it stays in frame
    const sx = -6.4 * THREE.MathUtils.clamp(S.aspect / 1.3, 0.5, 1);
    root.current.position.set(sx + Math.sin(t * 0.25) * 0.35, 4.7 + Math.sin(t * 0.55) * 0.22, -5);
      root.current.rotation.z = -1.2 + Math.sin(t * 0.4) * 0.06;
    }
    if (spin.current) spin.current.rotation.y = t * 0.35;
    const f = 0.85 + Math.sin(t * 31) * 0.08 + Math.sin(t * 17) * 0.07;
    if (flameA.current) flameA.current.scale.set(1, f, 1);
    if (flameB.current) flameB.current.scale.set(1, f * 0.9, 1);
    if (beacon.current) beacon.current.color.copy(beaconColor).multiplyScalar(Math.sin(t * 4) > 0.6 ? 4 : 0.3);
  });

  return (
    <group data-ev-id="ev_7c8d9eafb2" ref={root} scale={0.55}>
      <pointLight data-ev-id="ev_8d9eafc0c3" position={[1.5, 1.2, 2]} intensity={2.5} distance={6} color="#AFC4FF" />
      <group data-ev-id="ev_9eafc1d1d4" ref={spin}>
        <mesh data-ev-id="ev_afc1d2e2e5" geometry={hull}>
          <meshPhysicalMaterial data-ev-id="ev_c1d2e3f3f6" color="#DDE2EA" metalness={0.85} roughness={0.28} clearcoat={0.6} />
        </mesh>
        {/* red nose band + tail band */}
        <mesh data-ev-id="ev_d2e3f40407" position={[0, 1.02, 0]}>
          <cylinderGeometry data-ev-id="ev_e3f4051518" args={[0.305, 0.325, 0.09, 48]} />
          <meshPhysicalMaterial data-ev-id="ev_f405162629" color="#D7262B" roughness={0.3} clearcoat={1} />
        </mesh>
        <mesh data-ev-id="ev_051627373a" position={[0, -0.36, 0]}>
          <cylinderGeometry data-ev-id="ev_162738484b" args={[0.335, 0.31, 0.08, 48]} />
          <meshPhysicalMaterial data-ev-id="ev_273849595c" color="#D7262B" roughness={0.3} clearcoat={1} />
        </mesh>
        {/* porthole */}
        <mesh data-ev-id="ev_38495a6a6d" position={[0, 0.62, 0.335]}>
          <torusGeometry data-ev-id="ev_495a6b7b7e" args={[0.12, 0.025, 12, 32]} />
          <meshStandardMaterial data-ev-id="ev_5a6b7c8c8f" color="#9AA0A8" metalness={1} roughness={0.25} />
        </mesh>
        <mesh data-ev-id="ev_6b7c8d9d90" position={[0, 0.62, 0.33]}>
          <circleGeometry data-ev-id="ev_7c8d9eaea1" args={[0.11, 32]} />
          <meshBasicMaterial data-ev-id="ev_8d9eafbfb2" color="#6FE3FF" toneMapped={false} />
        </mesh>
        {/* fins */}
        {[0, 1, 2].map((i) =>
        <group data-ev-id="ev_9eafc0c0c3" key={i} rotation={[0, i * Math.PI * 2 / 3, 0]}>
            <mesh data-ev-id="ev_afc0d1d1d4" geometry={fin} position={[0.3, -0.12, 0]}>
              <meshPhysicalMaterial data-ev-id="ev_c0d1e2e2e5" color="#D7262B" roughness={0.3} clearcoat={1} />
            </mesh>
          </group>
        )}
        {/* nozzle */}
        <mesh data-ev-id="ev_d1e2f3f3f6" position={[0, -0.7, 0]}>
          <cylinderGeometry data-ev-id="ev_e2f3040407" args={[0.17, 0.24, 0.2, 32, 1, true]} />
          <meshStandardMaterial data-ev-id="ev_f304151518" color="#3A3D44" metalness={1} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* engine flame */}
        <mesh data-ev-id="ev_0415262629" ref={flameA} position={[0, -0.8, 0]}>
          <coneGeometry data-ev-id="ev_152637373a" args={[0.2, 0.9, 24, 1, true]} />
          <meshBasicMaterial data-ev-id="ev_263748484b" color="#FF8A3A" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh data-ev-id="ev_374859595c" ref={flameB} position={[0, -0.75, 0]}>
          <coneGeometry data-ev-id="ev_48596a6a6d" args={[0.1, 0.55, 20, 1, true]} />
          <meshBasicMaterial data-ev-id="ev_596a7b7b7e" color="#CFE6FF" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {/* blinking nose beacon */}
        <mesh data-ev-id="ev_6a7b8c8c8f" position={[0, 1.63, 0]}>
          <sphereGeometry data-ev-id="ev_7b8c9d9d90" args={[0.035, 12, 8]} />
          <meshBasicMaterial data-ev-id="ev_8c9daeaea1" ref={beacon} color="#FF3B3B" toneMapped={false} />
        </mesh>
      </group>
    </group>);

}
