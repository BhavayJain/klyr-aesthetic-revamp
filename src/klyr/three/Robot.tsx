import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { S } from '../shared';
import { useKlyrStore } from '../store';

const C = {
  suit: '#F1F1EE',
  red: '#D7262B',
  head: '#1B1C21',
  navy: '#2B3170',
  yellow: '#F2D21B',
  rim: '#8E9198',
  hand: '#232428'
};

function makeScreenTexture() {
  const w = 512;
  const h = 420;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const r = 70;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.arcTo(w, h, 0, h, r);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5FE3EE');
  g.addColorStop(1, '#2CB9CF');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let y = 6; y < h; y += 12) ctx.fillRect(0, y, w, 4);
  const vg = ctx.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, 320);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,40,60,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  // blush marks ///
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  [150, 362].forEach((cx) => {
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 20;
      ctx.beginPath();
      ctx.moveTo(x - 6, 318);
      ctx.lineTo(x + 6, 290);
      ctx.stroke();
    }
  });
  ctx.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** KLYRO — the waving astronaut chatbot standing next to the bottle. Click to chat. */
export function Robot() {
  const root = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const foreR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const setStore = useKlyrStore((st) => st.set);
  const screen = useMemo(() => makeScreenTexture(), []);

  useFrame(() => {
    if (root.current) root.current.visible = S.lit > 0.04;
    const t = S.reduced ? 0 : S.time;
    if (armR.current) armR.current.rotation.z = 2.5 + Math.sin(t * 1.6) * 0.08;
    if (foreR.current) foreR.current.rotation.z = Math.sin(t * 4.5) * 0.5;
    if (armL.current) armL.current.rotation.z = -0.14 + Math.sin(t * 1.6) * 0.04;
    if (bodyRef.current) bodyRef.current.position.y = (0.5 - 0.5 * Math.cos(t * 2.25 * 2)) * 0.02;
    if (head.current) {
      head.current.rotation.z = 0.07 + Math.sin(t * 4.5) * 0.03;
      head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, S.mouse.x * 0.35, 0.06);
      head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, S.mouse.y * 0.15, 0.06);
    }
    if (eyes.current) {
      const ph = t % 3.8;
      eyes.current.scale.y = ph < 0.12 ? 0.12 : 1;
    }
  });

  const suit = <meshPhysicalMaterial data-ev-id="ev_r0b0t00001" color={C.suit} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.3} />;
  const red = <meshPhysicalMaterial data-ev-id="ev_r0b0t00002" color={C.red} roughness={0.22} clearcoat={1} clearcoatRoughness={0.08} />;
  const navy = <meshPhysicalMaterial data-ev-id="ev_r0b0t00003" color={C.navy} roughness={0.4} clearcoat={0.5} />;
  const yellow = <meshStandardMaterial data-ev-id="ev_r0b0t00004" color={C.yellow} roughness={0.35} />;
  const hand = <meshPhysicalMaterial data-ev-id="ev_r0b0t00005" color={C.hand} roughness={0.5} clearcoat={0.4} />;

  return (
    <group data-ev-id="ev_r0b0t00006" ref={root} position={[1.85, 0, 0.9]} rotation={[0, -0.38, 0]} scale={1.1}>
      {/* click target */}
      <mesh data-ev-id="ev_r0b0t00007"
      position={[0, 1, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 10) return;
        setStore({ chatOpen: true });
      }}
      onPointerOver={() => document.body.style.cursor = 'pointer'}
      onPointerOut={() => document.body.style.cursor = 'auto'}>
        <boxGeometry data-ev-id="ev_r0b0t00008" args={[1.1, 2.1, 0.9]} />
        <meshBasicMaterial data-ev-id="ev_r0b0t00009" transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* boots */}
      {[-0.14, 0.14].map((x) =>
      <group data-ev-id="ev_r0b0t00010" key={x} position={[x, 0, 0.02]}>
          <RoundedBox data-ev-id="ev_r0b0t00011" args={[0.22, 0.2, 0.34]} radius={0.08} smoothness={4} position={[0, 0.12, 0.02]}>
            {navy}
          </RoundedBox>
          <RoundedBox data-ev-id="ev_r0b0t00012" args={[0.23, 0.04, 0.35]} radius={0.018} smoothness={3} position={[0, 0.02, 0.02]}>
            {yellow}
          </RoundedBox>
          <mesh data-ev-id="ev_r0b0t00013" position={[0, 0.28, -0.02]}>
            <cylinderGeometry data-ev-id="ev_r0b0t00014" args={[0.1, 0.1, 0.18, 24]} />
            {navy}
          </mesh>
        </group>
      )}

      <group data-ev-id="ev_r0b0t00015" ref={bodyRef}>
        {/* torso */}
        <mesh data-ev-id="ev_r0b0t00016" position={[0, 0.64, 0]} scale={[1, 1, 0.86]}>
          <capsuleGeometry data-ev-id="ev_r0b0t00017" args={[0.28, 0.24, 10, 32]} />
          {suit}
        </mesh>
        {/* dark V-collar */}
        <mesh data-ev-id="ev_r0b0t00018" position={[0, 0.9, 0.2]} rotation={[0.35, 0, Math.PI]}>
          <coneGeometry data-ev-id="ev_r0b0t00019" args={[0.06, 0.16, 3]} />
          <meshStandardMaterial data-ev-id="ev_r0b0t00020" color="#3A3C42" roughness={0.5} />
        </mesh>
        {/* red chest pocket stripe */}
        <RoundedBox data-ev-id="ev_r0b0t00021" args={[0.15, 0.035, 0.03]} radius={0.012} smoothness={3} position={[0.13, 0.7, 0.235]} rotation={[0, 0.3, -0.12]}>
          {red}
        </RoundedBox>
        {/* backpack */}
        <RoundedBox data-ev-id="ev_r0b0t00022" args={[0.36, 0.42, 0.14]} radius={0.06} smoothness={4} position={[0, 0.74, -0.25]}>
          {navy}
        </RoundedBox>
        {/* neck ring */}
        <mesh data-ev-id="ev_r0b0t00023" position={[0, 1.03, 0]}>
          <cylinderGeometry data-ev-id="ev_r0b0t00024" args={[0.11, 0.12, 0.07, 32]} />
          {yellow}
        </mesh>

        {/* left arm (resting) */}
        <group data-ev-id="ev_r0b0t00025" ref={armL} position={[-0.3, 0.86, 0]}>
          <mesh data-ev-id="ev_r0b0t00026" position={[0, -0.17, 0]}>
            <capsuleGeometry data-ev-id="ev_r0b0t00027" args={[0.085, 0.2, 8, 20]} />
            {suit}
          </mesh>
          <mesh data-ev-id="ev_r0b0t00028" position={[0, -0.37, 0.01]}>
            <sphereGeometry data-ev-id="ev_r0b0t00029" args={[0.09, 24, 16]} />
            {hand}
          </mesh>
        </group>

        {/* right arm (waving) */}
        <group data-ev-id="ev_r0b0t00030" ref={armR} position={[0.3, 0.86, 0]}>
          <mesh data-ev-id="ev_r0b0t00031" position={[0, -0.1, 0]}>
            <capsuleGeometry data-ev-id="ev_r0b0t00032" args={[0.085, 0.1, 8, 20]} />
            {suit}
          </mesh>
          <RoundedBox data-ev-id="ev_r0b0t00033" args={[0.04, 0.12, 0.03]} radius={0.012} smoothness={3} position={[0.085, -0.1, 0]}>
            {red}
          </RoundedBox>
          <group data-ev-id="ev_r0b0t00034" ref={foreR} position={[0, -0.2, 0]}>
            <mesh data-ev-id="ev_r0b0t00035" position={[0, -0.08, 0]}>
              <capsuleGeometry data-ev-id="ev_r0b0t00036" args={[0.08, 0.08, 8, 20]} />
              {suit}
            </mesh>
            <mesh data-ev-id="ev_r0b0t00037" position={[0, -0.22, 0]} scale={[1, 1.1, 0.85]}>
              <sphereGeometry data-ev-id="ev_r0b0t00038" args={[0.095, 24, 16]} />
              {hand}
            </mesh>
          </group>
        </group>

        {/* head */}
        <group data-ev-id="ev_r0b0t00039" ref={head} position={[0, 1.37, 0]}>
          <RoundedBox data-ev-id="ev_r0b0t00040" args={[0.7, 0.62, 0.58]} radius={0.17} smoothness={6}>
            <meshPhysicalMaterial data-ev-id="ev_r0b0t00041" color={C.head} roughness={0.3} clearcoat={0.9} clearcoatRoughness={0.1} />
          </RoundedBox>
          {/* glowing screen face */}
          <mesh data-ev-id="ev_r0b0t00042" position={[0, -0.03, 0.292]}>
            <planeGeometry data-ev-id="ev_r0b0t00043" args={[0.54, 0.443]} />
            <meshBasicMaterial data-ev-id="ev_r0b0t00044" map={screen} transparent toneMapped={false} color="#C8F4F8" />
          </mesh>
          <group data-ev-id="ev_r0b0t00045" ref={eyes} position={[0, 0.02, 0.295]}>
            {[-0.105, 0.105].map((x) =>
            <RoundedBox data-ev-id="ev_r0b0t00046" key={x} args={[0.065, 0.18, 0.006]} radius={0.003} smoothness={2} position={[x, 0, 0]}>
                <meshBasicMaterial data-ev-id="ev_r0b0t00047" color="#FFFFFF" toneMapped={false} />
              </RoundedBox>
            )}
          </group>
          {/* yellow ear patch */}
          <RoundedBox data-ev-id="ev_r0b0t00048" args={[0.04, 0.14, 0.15]} radius={0.015} smoothness={3} position={[0.355, -0.13, -0.02]}>
            {yellow}
          </RoundedBox>

          {/* simple antenna with a glowing tip (no helmet) */}
          <mesh data-ev-id="ev_r0b0t00059" position={[0, 0.39, 0]}>
            <cylinderGeometry data-ev-id="ev_r0b0t00060" args={[0.045, 0.06, 0.05, 20]} />
            <meshStandardMaterial data-ev-id="ev_r0b0t00055" color="#8E9198" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh data-ev-id="ev_r0b0t00061" position={[0, 0.5, 0]}>
            <cylinderGeometry data-ev-id="ev_r0b0t00062" args={[0.009, 0.009, 0.18, 8]} />
            <meshStandardMaterial data-ev-id="ev_r0b0t00063" color="#8E9198" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh data-ev-id="ev_r0b0t00050" position={[0, 0.61, 0]}>
            <sphereGeometry data-ev-id="ev_r0b0t00051" args={[0.04, 20, 14]} />
            <meshBasicMaterial data-ev-id="ev_r0b0t00052" color="#7FF0FA" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>);

}
