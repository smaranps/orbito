'use client';

import * as THREE from 'three';
import dynamic from 'next/dynamic';
import { useMemo, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { nextRoute } from '@/lib/nextRoute';
import Sidebar from '@/app/components/sidebar';
import type { NavId } from '@/app/components/sidebar';
import { ROLES } from '@/lib/roles';
import { Club, RINGS } from '@/lib/clubs';
import { useFrame } from '@react-three/fiber';
import ClubModal from '@/app/components/club';
import ClubOverlay from '../components/overlay';
import { Billboard, RoundedBox, Text, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import ApprovalsPanel from '@/app/components/approvalsPanel';
import ClubSettingsModal from '../components/clubSettings';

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

function CameraRig({
  selectedId,
  planetRefs,
  controlsRef,
}: {
  selectedId: string | null;
  planetRefs: React.MutableRefObject<Record<string, THREE.Group | null>>;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const prevPlanetPos = useRef<THREE.Vector3 | null>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);
  const offset = useMemo(() => new THREE.Vector3(), []);
  const sunOrigin = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const defaultCamPos = useMemo(() => new THREE.Vector3(0, 26, 44), []);
  const returningToOverview = useRef(false);

  useEffect(() => {
    prevPlanetPos.current = null;
  }, [selectedId]);

  useFrame(({ camera }, dt) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const targetGroup = selectedId ? planetRefs.current[selectedId] : null;

    if (targetGroup) {
      targetGroup.getWorldPosition(worldPos);

      if (!prevPlanetPos.current) {
        prevPlanetPos.current = worldPos.clone();
      } else {
        const delta = worldPos.clone().sub(prevPlanetPos.current);
        camera.position.add(delta);
        controls.target.add(delta);
        prevPlanetPos.current.copy(worldPos);
      }

      controls.target.lerp(worldPos, 1 - Math.exp(-6 * dt));
      offset.subVectors(camera.position, controls.target);
      const currentDist = offset.length();
      const desiredDist = 7;
      if (Math.abs(currentDist - desiredDist) > 0.05) {
        const nextDist = THREE.MathUtils.lerp(currentDist, desiredDist, 1 - Math.exp(-5 * dt));
        offset.setLength(nextDist);
        camera.position.copy(controls.target).add(offset);
      }
    } else {
      const t = 1 - Math.exp(-5 * dt);
      controls.target.lerp(sunOrigin, t);
      camera.position.lerp(defaultCamPos, t);
      if (
        camera.position.distanceTo(defaultCamPos) < 0.25 &&
        controls.target.distanceTo(sunOrigin) < 0.05
      ) {
        camera.position.copy(defaultCamPos);
        controls.target.copy(sunOrigin);
        returningToOverview.current = false;
      }
    }

    controls.update();
  });

  return null;
}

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

const PLANET_VERT = `
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vObjPos = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PLANET_FRAG = `
  uniform vec3 uColor;
  uniform float uSeed;
  uniform float uType; // 0 terran, 1 gas, 2 ringed gas, 3 lava, 4 desert
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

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
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 p = normalize(vObjPos);
    vec3 sp = p * 1.6 + uSeed * 10.0;
    vec3 base = uColor;
    vec3 dark = base * 0.35;
    vec3 light = mix(base, vec3(1.0), 0.55);
    vec3 col;
    vec3 emissive = vec3(0.0);

    bool isTerran = uType < 0.5;
    bool isGas    = uType > 0.5 && uType < 2.5;
    bool isLava   = uType > 2.5 && uType < 3.5;

    if (isGas) {
      float ringed = step(1.5, uType);
      float freq = mix(14.0, 9.0, ringed);
      float warp = fbm(sp * vec3(1.5, 4.0, 1.5)) * mix(1.2, 0.6, ringed);
      float bands = sin((p.y + warp * 0.25) * freq + uSeed * 6.0) * 0.5 + 0.5;
      float fine = fbm(vec3(p.x * 2.0, p.y * 18.0, p.z * 2.0) + uSeed);
      float t = clamp(bands * 0.65 + fine * 0.45, 0.0, 1.0);
      col = mix(dark, light, t);
    } else if (isTerran) {
      float h = fbm(sp * 1.4);
      float detail = fbm(sp * 6.0);
      float land = smoothstep(0.48, 0.54, h);
      vec3 sea = mix(vec3(0.02, 0.10, 0.32), vec3(0.05, 0.35, 0.55), smoothstep(0.3, 0.48, h));
      vec3 ground = mix(vec3(0.12, 0.38, 0.15), vec3(0.45, 0.36, 0.22), smoothstep(0.55, 0.72, h + detail * 0.2));
      col = mix(sea, ground, land);
      col = mix(col, base, 0.12);
      float cloud = smoothstep(0.55, 0.8, fbm(sp * 2.5 + uSeed * 5.0));
      col = mix(col, vec3(1.0), cloud * 0.8);
      float ice = smoothstep(0.82, 0.95, abs(p.y) + (h - 0.5) * 0.25);
      col = mix(col, vec3(0.93, 0.96, 1.0), ice);
    } else if (isLava) {
      float d = fbm(sp * 6.0);
      vec3 rock = mix(vec3(0.05, 0.03, 0.03), vec3(0.22, 0.11, 0.07), d);
      col = mix(rock, base * 0.25, 0.25);
      float crack = 1.0 - smoothstep(0.0, 0.06, abs(fbm(sp * 3.0 + 5.0) - 0.5));
      emissive = mix(vec3(0.9, 0.2, 0.02), vec3(1.0, 0.8, 0.2), d) * crack * 1.4;
    } else {
      // desert
      float h = fbm(sp * 1.2);
      float d = fbm(sp * 8.0);
      vec3 sand = mix(vec3(0.55, 0.30, 0.15), vec3(0.85, 0.60, 0.35), h);
      sand = mix(sand, base, 0.2);
      float streak = fbm(vec3(sp.x * 6.0, sp.y * 1.5, sp.z * 6.0));
      col = mix(sand * 0.7, sand * 1.15, streak);
      col *= 0.85 + d * 0.3;
      col = mix(col, vec3(0.93, 0.96, 1.0), smoothstep(0.9, 0.97, abs(p.y)));
    }

    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(-vWorldPos);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndl = dot(N, L);
    float diffuse = smoothstep(-0.08, 0.55, ndl);
    vec3 ambient = col * vec3(0.05, 0.07, 0.12);
    vec3 lit = col * diffuse * vec3(1.0, 0.97, 0.92);

    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 atmo = mix(uColor, vec3(0.6, 0.8, 1.0), 0.5) * fres * (0.25 + 0.75 * max(ndl + 0.3, 0.0));

    gl_FragColor = vec4(ambient + lit + atmo * 0.15 + emissive, 1.0);
  }
`;

const RING_VERT = `
  varying float vR;
  void main() {
    vR = length(position.xy);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const RING_FRAG = `
  uniform vec3 uColor;
  uniform float uInner;
  uniform float uOuter;
  uniform float uSeed;
  varying float vR;
  void main() {
    float t = (vR - uInner) / (uOuter - uInner);
    float bands = 0.5 + 0.5 * sin(t * 70.0 + uSeed * 20.0) * sin(t * 23.0 + uSeed * 5.0);
    float gap = 1.0 - smoothstep(0.0, 0.03, abs(t - 0.58)) * -1.0; // soft gap
    gap = smoothstep(0.0, 0.04, abs(t - 0.58));
    float edge = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.9, t);
    vec3 c = mix(uColor, vec3(0.95, 0.9, 0.8), 0.6) * (0.6 + bands * 0.5);
    gl_FragColor = vec4(c, edge * gap * (0.25 + bands * 0.55));
  }
`;

const ATMO_FRAG = `
  uniform vec3 uColor;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(-vWorldPos);
    float rim = pow(max(0.0, 0.75 - dot(N, V)), 2.5);
    float sunSide = smoothstep(-0.4, 0.5, dot(N, L));
    vec3 c = mix(uColor, vec3(0.6, 0.85, 1.0), 0.5);
    gl_FragColor = vec4(c, rim * sunSide * 0.45);
  }
`;

function seedFromId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}
const PLANET_TYPES = ['terran', 'gas', 'ringed', 'lava', 'desert'] as const;
type PlanetType = (typeof PLANET_TYPES)[number];
function planetTypeFor(club: { id: string; planetType?: PlanetType }): PlanetType {
  if (club.planetType && PLANET_TYPES.includes(club.planetType)) return club.planetType;
  return PLANET_TYPES[(seedFromId(club.id) >>> 3) % PLANET_TYPES.length];
}
function Planet({
  club,
  isSelected,
  onSelect,
  registerRef,
}: {
  club: Club;
  isSelected: boolean;
  onSelect: () => void;
  registerRef: (el: THREE.Group | null) => void;
}) {
  

  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [textW, setTextW] = useState(3);
  const seed = useMemo(() => seedFromId(club.id), [club.id]);
  const type = useMemo(() => planetTypeFor(club as any), [club]);
  const typeIndex = PLANET_TYPES.indexOf(type);
  const isGas = type === 'gas' || type === 'ringed';
  const tilt = ((seed % 40) - 20) * (Math.PI / 180);

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(club.color) },
      uSeed: { value: (seed % 1000) / 1000 },
      uType: { value: typeIndex },
    }),
    [club.color, seed, typeIndex]
  );
  const atmoUniforms = useMemo(() => ({ uColor: { value: new THREE.Color(club.color) } }), [club.color]);

  const size = isGas ? 1.9 : 1.5;
  const ringUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(club.color) },
      uInner: { value: size * 1.35 },
      uOuter: { value: size * 2.3 },
      uSeed: { value: (seed % 1000) / 1000 },
    }),
    [club.color, seed, size]
  );
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += (dt * 0.3) / (club.ring + 1);
    if (spin.current) spin.current.rotation.y += dt * 0.25;
  });

  const pillW = textW + 1.5;

  return (
    <group ref={group} rotation={[0, club.angle, 0]}>
      <group ref={registerRef} position={[RINGS[club.ring] ?? RINGS[0], 0, 0]}>
        <group
          scale={hovered || isSelected ? 1.12 : 1}
          rotation={[0, 0, tilt]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = '';
          }}
        >
          <mesh ref={spin}>
            <sphereGeometry args={[size, 48, 48]} />
            <shaderMaterial uniforms={uniforms} vertexShader={PLANET_VERT} fragmentShader={PLANET_FRAG} />
          </mesh>
          <mesh scale={1.14}>
            <sphereGeometry args={[size, 32, 32]} />
            <shaderMaterial
              uniforms={atmoUniforms}
              vertexShader={PLANET_VERT}
              fragmentShader={ATMO_FRAG}
              transparent
              depthWrite={false}
              side={THREE.BackSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
                  {type === 'ringed' && (
            <mesh rotation={[-Math.PI / 2 + 0.35, 0, 0]}>
              <ringGeometry args={[size * 1.35, size * 2.3, 128]} />
              <shaderMaterial
                uniforms={ringUniforms}
                vertexShader={RING_VERT}
                fragmentShader={RING_FRAG}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

        {!isSelected &&(

        <Billboard position={[0, size + 0.9, 0]}>
          <RoundedBox args={[pillW, 0.95, 0.02]} radius={0.47} smoothness={4} renderOrder={10}>
            <meshBasicMaterial color="#06111c" transparent opacity={hovered || isSelected ? 0.88 : 0.6} depthWrite={false} />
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
)}
      </group>
    </group>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [school, setSchool] = useState<{ name: string; roleKey: string; roleLabel: string } | null>(null);
  const [tab, setTab] = useState<NavId>('system');
  const [collapsed, setCollapsed] = useState(false);
  const [clubs, setClubs] = useState<Club[]>([]);
  const canCreateClubs = school?.roleKey === 'staff' || school?.roleKey === 'owner';
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const planetRefs = useRef<Record<string, THREE.Group | null>>({});
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const selectedClub = clubs.find((c) => c.id === selectedClubId) ?? null;
  const isSchoolAdmin = school?.roleKey === 'owner' || school?.roleKey === 'staff';
  const uid = auth.currentUser?.uid;
  const isOwner = school?.roleKey === 'owner';
  const editableClubs = clubs.filter((c) => isOwner || c.createdBy === uid);
  const canApproveMembers = !!selectedClub && (isOwner || selectedClub.createdBy === uid);
  const canManageClub =
  !!selectedClub &&
  (isSchoolAdmin || (selectedClub.leaderIds ?? []).includes(auth.currentUser?.uid ?? ''));
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedClubId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!profile) return;
    const q = query(collection(db, 'clubs'), where('schoolId', '==', profile.schoolId));
    return onSnapshot(q, (snap) =>
      setClubs(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Club))
    );
  }, [profile]);

  const spacedClubs = useMemo(() => {
    const byRing: Record<number, Club[]> = {};
    for (const c of clubs) {
      if (!byRing[c.ring]) byRing[c.ring] = [];
      byRing[c.ring].push(c);
    }
    const result: Club[] = [];
    for (const ringKey of Object.keys(byRing)) {
      const ringIndex = Number(ringKey);
      const group = [...byRing[ringIndex]].sort((a, b) => a.id.localeCompare(b.id));
      const step = (Math.PI * 2) / group.length;
      const ringOffset = ringIndex * 0.85;

      group.forEach((club, i) => {
        result.push({
          ...club,
          angle: ringOffset + i * step,
        });
      });
    }

    return result;
  }, [clubs]);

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
        <SpaceBackground onPointerMissed={() => setSelectedClubId(null)}>
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enablePan={false}
            enableDamping
            dampingFactor={0.08}
            rotateSpeed={0.6}
            zoomSpeed={0.7}
            minDistance={selectedClubId ? 4 : 9}
            maxDistance={70}
            maxPolarAngle={Math.PI / 2.1}
          />
          <CameraRig
            selectedId={selectedClubId}
            planetRefs={planetRefs}
            controlsRef={controlsRef}
          />
          <Sun />
          {RINGS.map((r) => (
            <Ring key={r} radius={r} />
          ))}
         
          {spacedClubs.map((c) => (
            <Planet
              key={c.id}
              club={c}
              isSelected={selectedClubId === c.id}
              onSelect={() => setSelectedClubId(c.id)}
              registerRef={(el) => {
                planetRefs.current[c.id] = el;
              }}
            />
          ))}
          
        </SpaceBackground>
        {selectedClub && auth.currentUser && (
  <ClubOverlay
    club={selectedClub}
    userId={auth.currentUser.uid}
    userName={profile.name}
    collapsed={collapsed}
    canManage={canManageClub} 
    canApprove={canApproveMembers}
    onClose={() => setSelectedClubId(null)}
  />
)}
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
     {tab === 'trash' && canCreateClubs && (
  <ClubSettingsModal
    clubs={editableClubs}
    initialClubId={selectedClubId}
    onClose={() => setTab('system')}
    onDeleted={(deletedId) => {
      if (selectedClubId === deletedId) setSelectedClubId(null);
    }}
  />
)}
      {tab === 'approvals' && school?.roleKey === 'owner' && (
        <ApprovalsPanel schoolId={profile.schoolId} onClose={() => setTab('system')} />
      )}
    </>
  );
}