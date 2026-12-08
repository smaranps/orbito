'use client';

import type { ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import './space.css';

export default function SpaceBackground({ children }: { children?: ReactNode }) {
  return (
    <div className="space">
      <Canvas
        className="space-canvas"
        camera={{ position: [0, 18, 34], fov: 50 }}
        gl={{ alpha: true }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 0, 0]} intensity={2.3} decay={0} />

        <Stars radius={150} depth={80} count={2800} factor={5} saturation={0} fade speed={0.6} />

        {children}
      </Canvas>
    </div>
  );
}