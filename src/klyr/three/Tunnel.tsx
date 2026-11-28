import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { S, NOISE_GLSL } from '../shared';

// Brick arcade at night: aged terracotta brick, warm lamp bands rushing past.
const WALL_VERT = /* glsl */`
${NOISE_GLSL}
varying vec2 vUv;
varying vec3 vPos;
void main() {
  vUv = uv;
  vec3 p = position;
  p.xy *= 1.0 - vn(vec2(atan(p.x, p.y) * 3.0, p.z * 0.2)) * 0.04;
  vPos = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const WALL_FRAG = /* glsl */`
uniform float uTime;
uniform float uOpacity;
uniform vec3 uAccent;
varying vec2 vUv;
varying vec3 vPos;
${NOISE_GLSL}
void main() {
  float v = vUv.y;
  vec2 b = vec2(vUv.x * 56.0, v * 300.0);
  b.x += step(1.0, mod(floor(b.y), 2.0)) * 0.5;
  vec2 bf = fract(b);
  vec2 be = min(bf, 1.0 - bf) * vec2(1.0, 2.2);
  float mortar = 1.0 - smoothstep(0.03, 0.07, min(be.x, be.y));
  vec2 bid = floor(b);
  vec3 brick = mix(vec3(0.26, 0.26, 0.28), vec3(0.36, 0.36, 0.38), h2(bid).x);
  brick *= 0.8 + 0.35 * vn(b * vec2(3.0, 1.5) + bid);
  vec3 col = mix(brick, vec3(0.42, 0.38, 0.33), mortar) * 0.45;
  float band = pow(0.5 + 0.5 * sin(v * 60.0 - uTime * 2.4), 10.0);
  col += col * vec3(2.4, 2.4, 2.5) * band + vec3(0.95, 0.97, 1.0) * band * 0.15 + uAccent * 0.08 * band;
  gl_FragColor = vec4(col, uOpacity * 0.96);
}
`;

const VERT = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const GLOW_FRAG = /* glsl */`
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = pow(smoothstep(1.0, 0.0, d), 2.2) * uOpacity;
  gl_FragColor = vec4(vec3(1.35, 1.28, 1.15), a);
}
`;

export function Tunnel() {
  const group = useRef<THREE.Group>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const glowMat = useRef<THREE.ShaderMaterial>(null);

  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(7, 7, 130, 64, 120, true);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const rings = useMemo(() => Array.from({ length: 12 }, (_, i) => -344 - i * 10), []);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uOpacity: { value: 0 }, uAccent: { value: new THREE.Color('#7FD4FF') } }),
    []
  );
  const glowUniforms = useMemo(() => ({ uOpacity: { value: 0 } }), []);

  useFrame(() => {
    const p = S.progress;
    const vis = p > 0.76 && p < 0.945;
    if (group.current) group.current.visible = vis;
    if (!vis || !mat.current) return;
    const op = THREE.MathUtils.smoothstep(p, 0.78, 0.83) * (1 - THREE.MathUtils.smoothstep(p, 0.905, 0.94));
    mat.current.uniforms.uTime.value = S.time;
    mat.current.uniforms.uOpacity.value = op;
    mat.current.uniforms.uAccent.value.copy(S.accent);
    if (glowMat.current) glowMat.current.uniforms.uOpacity.value = THREE.MathUtils.smoothstep(p, 0.84, 0.9);
  });

  return (
    <group data-ev-id="ev_be0a74d661" ref={group} visible={false}>
			<mesh data-ev-id="ev_43fa5697eb" geometry={geo} position={[0, 4.2, -400]}>
				<shaderMaterial data-ev-id="ev_ab1d24ee7a"
        ref={mat}
        vertexShader={WALL_VERT}
        fragmentShader={WALL_FRAG}
        uniforms={uniforms}
        transparent
        side={THREE.BackSide}
        depthWrite={false} />
        
			</mesh>
			{rings.map((z) =>
      <mesh data-ev-id="ev_9b715df6a1" key={z} position={[0, 4.2, z]}>
					<torusGeometry data-ev-id="ev_bc74df82ed" args={[6.1, 0.12, 12, 96]} />
					<meshStandardMaterial data-ev-id="ev_dbc5f37f49" color="#B8894A" metalness={1} roughness={0.32} emissive="#3A2208" emissiveIntensity={0.5} envMapIntensity={1.2} />
				</mesh>
      )}
			<mesh data-ev-id="ev_0c2db31a00" position={[0, 4.2, -463]}>
				<planeGeometry data-ev-id="ev_7a1a020132" args={[26, 26]} />
				<shaderMaterial data-ev-id="ev_1051461dbc"
        ref={glowMat}
        vertexShader={VERT}
        fragmentShader={GLOW_FRAG}
        uniforms={glowUniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending} />
        
			</mesh>
		</group>);

}