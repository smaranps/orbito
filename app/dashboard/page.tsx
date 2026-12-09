'use client';

import * as THREE from 'three';
import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { useEffect, useState,useRef} from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc,collection,query, where, onSnapshot,addDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { nextRoute } from '@/lib/nextRoute';
import Sidebar from '@/app/components/sidebar';
import type { NavId } from '@/app/components/sidebar';
import { signOut } from 'firebase/auth';
import { ROLES } from '@/lib/roles';
import {Club, RINGS} from '@/lib/clubs'
import { useFrame } from "@react-three/fiber";
import ClubModal from '@/app/components/club';
import { Billboard, RoundedBox, Text,OrbitControls } from '@react-three/drei';
import ApprovalsPanel from '@/app/components/approvalsPanel';


const SpaceBackground = dynamic(() => import('@/app/components/spaceBackground'), { ssr: false });
type Profile = { name: string; email: string; photoURL: string | null; schoolId: string };

const SUN_VERT = `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
const SUN_FRAG = `
  uniform float uTime;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;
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
    vec3 p = normalize(vPos) * 2.2;
    float n1 = fbm(p + vec3(0.0, uTime * 0.12, uTime * 0.08));
    float n2 = fbm(p * 1.8 - vec3(uTime * 0.10, 0.0, uTime * 0.15));
    float heat = smoothstep(0.25, 0.85, n1 * 0.6 + n2 * 0.5);
    vec3 deep = vec3(0.106, 0.569, 0.808); 
    vec3 mid  = vec3(0.35, 0.72, 0.86);
    vec3 hot  = vec3(0.914, 0.922, 0.796);
    vec3 col = mix(deep, mid, smoothstep(0.0, 0.5, heat));
    col = mix(col, hot, smoothstep(0.45, 1.0, heat));
    float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.5);
    col += vec3(0.1, 0.55, 0.9) * rim * 0.9;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function Sun() {
  const body = useRef<THREE.Mesh>(null);
  const halo1 = useRef<THREE.Sprite>(null);
  const halo2 = useRef<THREE.Sprite>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const glow = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(233,235,203,.95)');
    g.addColorStop(0.25, 'rgba(27,145,206,.55)');
    g.addColorStop(1, 'rgba(27,145,206,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    uniforms.uTime.value = t;
    if (body.current) body.current.rotation.y += dt * 0.05;
    const a = 24 * (1 + 0.04 * Math.sin(t * 1.1));
    const b = 36 * (1 + 0.06 * Math.sin(t * 0.7 + 1.5));
    halo1.current?.scale.set(a, a, 1);
    halo2.current?.scale.set(b, b, 1);
  });

  return (
    <>
      <mesh ref={body}>
        <sphereGeometry args={[4, 64, 64]} />
        <shaderMaterial uniforms={uniforms} vertexShader={SUN_VERT} fragmentShader={SUN_FRAG} />
      </mesh>

      <sprite ref={halo1} scale={[24, 24, 1]}>
        <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
      </sprite>
      <sprite ref={halo2} scale={[36, 36, 1]}>
        <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.35} />
      </sprite>
    </>
  );
}

function Ring({ radius }: { radius: number }) {
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.04, radius + 0.04, 128]} />
        <meshBasicMaterial color="#E9EBCB" transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
    );
  }
  function Planet({ club }: { club: Club }) {
    const group = useRef<THREE.Group>(null);
    const [hovered, setHovered] = useState(false);
    const [textW, setTextW] = useState(3); 
  
    useFrame((_, dt) => {
      if (group.current) group.current.rotation.y += (dt * 0.3) / (club.ring + 1);
    });
  
    const pillW = textW + 1.5; 
  
    return (
      <group ref={group} rotation={[0, club.angle, 0]}>
        <group position={[RINGS[club.ring] ?? RINGS[0], 0, 0]}>
          <mesh
            scale={hovered ? 1.12 : 1}
            onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
            onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; }}
          >
            <sphereGeometry args={[1.5, 26, 26]} />
            <meshStandardMaterial color={club.color} roughness={0.85} />
          </mesh>
          <Billboard position={[0, 2.4, 0]}>
            <RoundedBox args={[pillW, 0.95, 0.02]} radius={0.47} smoothness={4} renderOrder={10}>
              <meshBasicMaterial
                color="#06111c"
                transparent
                opacity={hovered ? 0.88 : 0.6}
                depthWrite={false}
              />
            </RoundedBox>
            <mesh position={[-pillW / 2 + 0.5, 0, 0.03]} renderOrder={11}>
              <circleGeometry args={[0.2, 24]} />
              <meshBasicMaterial color={club.color} depthWrite={false} />
            </mesh>
  
            <Text
              position={[-pillW / 2 + 0.9, 0, 0.04]}
              anchorX="left"
              anchorY="middle"
              fontSize={0.42}
              color="#F5F7F3"
              renderOrder={12}
              onSync={(t: any) => {
                const b = t.textRenderInfo?.blockBounds; 
                if (b) setTextW(b[2] - b[0]);
              }}
            >
              {club.name}
            </Text>
          </Billboard>
        </group>
      </group>
    );
  }

export default function DashboardPage() {
    
    const router = useRouter();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [school, setSchool] = useState<{ name: string; roleKey: string; roleLabel: string } | null>(null);
    const [tab, setTab] = useState<NavId>('system');
    const [collapsed, setCollapsed] = useState(false)
    const [clubs, setClubs] = useState<Club[]>([]);
    const canCreateClubs = school?.roleKey === 'staff' || school?.roleKey === 'owner';

    useEffect(() => {
      if (!profile) return;
      const q = query(collection(db, 'clubs'), where('schoolId', '==', profile.schoolId));
      return onSnapshot(q, (snap) =>
        setClubs(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Club))
      );
    }, [profile]);
    
    useEffect(() => {
      return onAuthStateChanged(auth, async (u) => {
        if (!u) return router.replace('/login');
    
        const route = await nextRoute(u);
        if (route !== '/dashboard') return router.replace(route);
    
        const snap = await getDoc(doc(db, 'users', u.uid));
        const p = snap.data() as Profile;
        setProfile(p);
        const [s, m] = await Promise.all([
          getDoc(doc(db, 'schools', p.schoolId)),
          getDoc(doc(db, 'schools', p.schoolId, 'members', u.uid)),
        ]);
        const roleKey = m.data()?.role ?? 'member';
        setSchool({
          name: s.data()?.name ?? '',
          roleKey,
          roleLabel: roleKey === 'owner' ? 'School Owner' : ROLES.find((r) => r.key === roleKey)?.value ?? '',
        });
      });
    }, [router]);
    

    if (!profile) return null;

  
    return (
      <>
        <div
          style={{
            position: 'fixed',
            top: 0,
            bottom: 0,
            right: 0,
            left: collapsed ? 72 : '30%',
            transition: 'left 0.25s ease',
            transform: 'translateZ(0)',
            overflow: 'hidden',
          }}
        >
         <SpaceBackground>
         <OrbitControls
    makeDefault
    enablePan={false}
    enableDamping
    dampingFactor={0.08}
    rotateSpeed={0.6}
    zoomSpeed={0.7}
    minDistance={9}
    maxDistance={70}
    maxPolarAngle={Math.PI / 2.1}
  />
  <Sun />
  {RINGS.map((r) => <Ring key={r} radius={r} />)}
  {clubs.map((c) => <Planet key={c.id} club={c} />)}
</SpaceBackground>
        </div>
    
        <Sidebar
          name={profile.name}
          photoURL={profile.photoURL}
          schoolName={school?.name}
          roleKey={school?.roleKey}
          roleLabel={school?.roleLabel}
          active={tab}
          collapsed={collapsed}
          onToggle={() => setCollapsed((c) => !c)}
          onSelect={setTab}
          onLogout={async () => {
            await signOut(auth);
            router.replace('/login');
          }}
        />
        {tab === 'manage' && canCreateClubs && (
  <ClubModal
    schoolId={profile.schoolId}
    clubCount={clubs.length}
    onClose={() => setTab('system')}
  />
)}
{tab === 'approvals' && school?.roleKey === 'owner' && (
  <ApprovalsPanel schoolId={profile.schoolId} onClose={() => setTab('system')} />
)}
      </>
    );
}