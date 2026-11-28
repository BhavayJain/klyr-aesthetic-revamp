import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { INGREDIENTS, DROP_POSITIONS, type Ingredient } from '../data';
import { makeMoleculeTexture } from '../molecules';
import { S } from '../shared';
import { useKlyrStore } from '../store';
import { useScramble } from '../useScramble';

let glowTex: THREE.CanvasTexture | null = null;
function getGlowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.3)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

function DropHUD({ ing, onOpen, visible }: {ing: Ingredient;onOpen: (slug: string) => void;visible: boolean;}) {
  const name = useScramble(visible ? ing.name : '');
  return (
    <Html center zIndexRange={[20, 0]} wrapperClass="pointer-events-none">
			<div data-ev-id="ev_4f0a89c002"
      aria-hidden={!visible}
      className={`relative w-[min(220px,calc(100vw-56px))] -translate-y-[160px] text-left font-mono text-[#F1EADB] transition-opacity duration-500 sm:w-[300px] sm:-translate-y-[190px] ${visible ? 'opacity-100' : 'invisible opacity-0'}`}>
        
				<span data-ev-id="ev_40cb1eaaa2" className="absolute -left-[26px] top-[14px] h-px w-5 bg-[#E6D6B8]/40" />
				<span data-ev-id="ev_c31c5d6d3c" className="absolute -left-3.5 -top-2 size-2.5 border-l border-t border-[#E6D6B8]/50" />
				<span data-ev-id="ev_961fff7759" className="absolute -bottom-2 -right-3.5 size-2.5 border-b border-r border-[#E6D6B8]/50" />
				<div data-ev-id="ev_6b5c12a416" className="text-[9px] tracking-[0.24em] text-[#E6D6B8]/60">{ing.tag}</div>
				<div data-ev-id="ev_f8f2256254" className="ice-text my-1 font-display text-[15px] tracking-[0.1em]">{name}</div>
				<div data-ev-id="ev_37d6738834" className="text-[9px] tracking-[0.16em] text-[var(--klyr-accent)]">{ing.readout}</div>
				<div data-ev-id="ev_44b760ee85" className="text-[9px] tracking-[0.16em] text-[#E6D6B8]/45">{ing.code}</div>
				<button data-ev-id="ev_dc0715946c"
        type="button"
        tabIndex={visible ? 0 : -1}
        className={`frost-btn ${visible ? 'pointer-events-auto' : 'pointer-events-none'} mt-2.5 inline-block cursor-pointer touch-manipulation px-3 py-1.5 pointer-coarse:px-4 pointer-coarse:py-3 font-mono text-[10px] tracking-[0.2em] text-[#F1EADB]`}
        onClick={(e) => {
          e.stopPropagation();
          onOpen(ing.slug);
        }}>
          
					[ CLICK TO EXPLORE ]
				</button>
				<div data-ev-id="ev_71f6d7191b" className="mt-2 text-[9px] tracking-[0.24em] text-[#E6D6B8]/45">{'46.8182° N / 8.2275° E — EST. 2026'}</div>
			</div>
		</Html>);

}

// Water-drop silhouette: round belly, tapered tip.
function makeDropGeometry() {
  const pts: THREE.Vector2[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI;
    let y = -Math.cos(a);
    let r = Math.sin(a);
    if (y > 0) {
      r *= 1 - 0.55 * Math.pow(y, 0.9);
      y *= 1 + 0.65 * y;
    }
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  const g = new THREE.LatheGeometry(pts, 64);
  g.scale(0.9, 0.9, 0.9);
  return g;
}

interface DropProps {
  ing: Ingredient;
  index: number;
  position: [number, number, number];
  active: boolean;
  onOpen: (slug: string) => void;
}

function WaterDrop({ ing, index, position, active, onOpen }: DropProps) {
  const group = useRef<THREE.Group>(null);
  const mol = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Sprite>(null);
  const inner = useRef<THREE.MeshPhysicalMaterial>(null);

  const geo = useMemo(() => makeDropGeometry(), []);
  const molTex = useMemo(() => makeMoleculeTexture(ing.molecule), [ing.molecule]);
  const gTex = useMemo(() => getGlowTexture(), []);

  useFrame((_, dtRaw) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(dtRaw, 0.05);
    if (!S.reduced) {
      g.rotation.y += dt * 0.25;
      g.rotation.z = Math.sin(S.time * 0.4 + index) * 0.06;
      g.position.y = Math.sin(S.time * 0.6 + index * 1.7) * 0.28;
      const wob = 1 + Math.sin(S.time * 2.2 + index) * 0.015;
      g.scale.y = g.scale.x * wob;
    }
    const s = THREE.MathUtils.damp(g.scale.x, active ? 1.72 : 1.5, 4, dt);
    g.scale.x = s;
    g.scale.z = s;
    if (S.reduced) g.scale.y = s;
    if (mol.current) mol.current.rotation.y -= dt * 0.55;
    if (glow.current) (glow.current.material as THREE.SpriteMaterial).color.copy(S.accent);
    if (inner.current) inner.current.color.copy(S.accent).lerp(new THREE.Color('#FFFFFF'), 0.6);
  });

  return (
    <group data-ev-id="ev_4868c610e1" position={position}>
			<group data-ev-id="ev_cbca6b6008" ref={group} scale={1.5}>
				<mesh data-ev-id="ev_3cfa3f4148" geometry={geo} scale={0.96}>
					<meshPhysicalMaterial data-ev-id="ev_17222a6939"
          ref={inner}
          transparent
          opacity={0.2}
          roughness={0.15}
          side={THREE.BackSide}
          depthWrite={false}
          envMapIntensity={1} />
          
				</mesh>
				<sprite data-ev-id="ev_76d0523b56" ref={glow} scale={[3.2, 3.2, 1]}>
					<spriteMaterial data-ev-id="ev_d022a4bd18" map={gTex} transparent opacity={0.34} depthWrite={false} blending={THREE.AdditiveBlending} />
				</sprite>
				<mesh data-ev-id="ev_0089b186ae" ref={mol}>
					<planeGeometry data-ev-id="ev_731cfda02d" args={[1.2, 1.2]} />
					<meshBasicMaterial data-ev-id="ev_1f9f1c9ae2" map={molTex} transparent depthWrite={false} side={THREE.DoubleSide} />
				</mesh>
				<mesh data-ev-id="ev_ddfabca0ca"
        geometry={geo}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 10) return;
          onOpen(ing.slug);
        }}
        onPointerOver={() => document.body.style.cursor = 'pointer'}
        onPointerOut={() => document.body.style.cursor = 'auto'}>
          
					<meshPhysicalMaterial data-ev-id="ev_b6ca7b336f"
          color="#FFFFFF"
          transparent
          opacity={0.22}
          roughness={0.02}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.02}
          ior={1.33}
          specularIntensity={1}
          envMapIntensity={2.4}
          depthWrite={false} />
          
				</mesh>
				<DropHUD ing={ing} onOpen={onOpen} visible={active} />
			</group>
		</group>);

}

export function Ingredients({ onOpen }: {onOpen: (slug: string) => void;}) {
  const sceneIndex = useKlyrStore((st) => st.sceneIndex);
  const ingredientIndex = useKlyrStore((st) => st.ingredientIndex);
  const overlayOpen = useKlyrStore((st) => !!st.overlaySlug);

  return (
    <group data-ev-id="ev_0498157f6c">
			{INGREDIENTS.map((ing, i) =>
      <WaterDrop
        key={ing.slug}
        ing={ing}
        index={i}
        position={DROP_POSITIONS[i]}
        active={sceneIndex === 2 && ingredientIndex === i && !overlayOpen}
        onOpen={onOpen} />

      )}
		</group>);

}