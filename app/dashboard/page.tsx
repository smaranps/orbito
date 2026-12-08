'use client';

import * as THREE from 'three';
import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { nextRoute } from '@/lib/nextRoute';
import Sidebar from '@/app/components/sidebar';
import type { NavId } from '@/app/components/sidebar';
import { signOut } from 'firebase/auth';
import { ROLES } from '@/lib/roles';




const SpaceBackground = dynamic(() => import('@/app/components/spaceBackground'), { ssr: false });
type Profile = { name: string; email: string; photoURL: string | null; schoolId: string };

function Sun() {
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

  
  return (
    <>
      <mesh>
      <sphereGeometry args={[4, 48, 48]} />
        <meshBasicMaterial color="#E9EBCB" />
      </mesh>
      <sprite scale={[24, 24, 1]}>
        <spriteMaterial map={glow} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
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

export default function DashboardPage() {
    
    const router = useRouter();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [school, setSchool] = useState<{ name: string; roleKey: string; roleLabel: string } | null>(null);
    const [tab, setTab] = useState<NavId>('system');
    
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
          <SpaceBackground>
            <Sun />
            <Ring radius={14.5} />
            <Ring radius={20} />
            <Ring radius={26.5} />
          </SpaceBackground>
      
          <Sidebar
            name={profile.name}
            photoURL={profile.photoURL}
            schoolName={school?.name}
            roleKey={school?.roleKey}
            roleLabel={school?.roleLabel}
            active={tab}
            onSelect={setTab}
            onLogout={async () => {
              await signOut(auth);
              router.replace('/login');
            }}
          />
        </>
      );
}