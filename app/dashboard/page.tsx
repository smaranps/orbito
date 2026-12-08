'use client';

import * as THREE from 'three';
import dynamic from 'next/dynamic';
import { useMemo } from 'react';

const SpaceBackground = dynamic(() => import('@/app/components/spaceBackground'), { ssr: false });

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
  return (
    <>
      <SpaceBackground>
        <Sun />
        <Ring radius={15} />
        <Ring radius={20.5} />
        <Ring radius={26} />
      </SpaceBackground>
    </>
  );
}