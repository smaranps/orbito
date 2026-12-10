'use client';

import { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import './space.css';
const NEB_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEB_FRAG = `
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 p = normalize(vDir) * 1.6;
    float n = fbm(p + vec3(uTime * 0.010, 0.0, uTime * 0.006));
    float m = fbm(p * 2.2 - vec3(0.0, uTime * 0.008, 0.0) + 5.0);

    vec3 teal   = vec3(0.28, 0.47, 0.46);
    vec3 blue   = vec3(0.106, 0.569, 0.808);
    vec3 violet = vec3(0.30, 0.22, 0.55);

    vec3 col = mix(teal, blue, m);
    col = mix(col, violet, smoothstep(0.5, 0.9, n) * 0.6);

    float cloud = smoothstep(0.42, 0.8, n);
    gl_FragColor = vec4(col, cloud * (0.10 + 0.22 * m));
  }
`;

function Nebula() {
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((state, dt) => {
    uniforms.uTime.value = state.clock.elapsedTime;
    if (mesh.current) mesh.current.rotation.y += dt * 0.004;
  });

  return (
    <mesh ref={mesh} renderOrder={-10}>
      <sphereGeometry args={[320, 48, 48]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={NEB_VERT}
        fragmentShader={NEB_FRAG}
        side={THREE.BackSide}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
function ShootingStar() {
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const s = useRef({
    wait: 3 + Math.random() * 6,
    life: 0,
    from: new THREE.Vector3(),
    dir: new THREE.Vector3(),
  });
  const axis = useMemo(() => new THREE.Vector3(1, 0, 0), []);

  useFrame((_, dt) => {
    const m = mesh.current;
    const st = s.current;
    if (!m || !mat.current) return;
    if (st.life <= 0) {
      m.visible = false;
      st.wait -= dt;
      if (st.wait > 0) return;
      const a = Math.random() * Math.PI * 2;
      st.from.set(Math.cos(a) * 90, 15 + Math.random() * 40, Math.sin(a) * 90);
      st.dir
        .set(-Math.cos(a) + (Math.random() - 0.5) * 0.6, -0.25, -Math.sin(a) + (Math.random() - 0.5) * 0.6)
        .normalize();
      m.quaternion.setFromUnitVectors(axis, st.dir);
      st.life = 1;
      st.wait = 7 + Math.random() * 12;
      m.visible = true;
    }

    st.life -= dt / 0.9; 
    const p = 1 - Math.max(st.life, 0);
    m.position.copy(st.from).addScaledVector(st.dir, p * 80);
    mat.current.opacity = Math.sin(p * Math.PI) * 0.9;
  });

  return (
    <mesh ref={mesh} visible={false}>
      <boxGeometry args={[10, 0.14, 0.14]} />
      <meshBasicMaterial ref={mat} color="#F5F7F3" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}
export default function SpaceBackground({
  children,
  onPointerMissed,
}: {
  children?: ReactNode;
  onPointerMissed?: () => void;
}) {
  return (
    <div className="space">
      <Canvas
        className="space-canvas"
        camera={{ position: [0, 18, 34], fov: 50 }}
        gl={{ alpha: true }}
        dpr={[1, 1.75]}
        onPointerMissed={onPointerMissed}
      >
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 0, 0]} intensity={2.3} decay={0} />
        <Nebula />
        <Stars radius={120} depth={60} count={2500} factor={4} saturation={0} fade speed={0.5} />
        <Stars radius={200} depth={80} count={1200} factor={8} saturation={0.5} fade speed={1.2} />
        <Sparkles count={140} scale={[70, 24, 70]} size={2.2} speed={0.15} opacity={0.35} color="#E9EBCB" />

        <ShootingStar />
        <ShootingStar />

        {children}
      </Canvas>
    </div>
  );
}