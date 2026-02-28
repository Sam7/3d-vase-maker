"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import { VaseMesh } from "./vase-mesh";
import { Ground } from "./ground";
import { useGeometry } from "@/hooks/use-geometry";

function Scene() {
  // Hooks must be inside Canvas (R3F context)
  // But useGeometry only uses Zustand, so it works here
  useGeometry();

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[60, 120, 80]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-40, 60, -60]} intensity={0.3} />

      {/* Environment for reflections */}
      <Environment preset="studio" />

      {/* Ground plane + contact shadows */}
      <Ground />
      <ContactShadows
        position={[0, -0.01, 0]}
        opacity={0.4}
        scale={200}
        blur={2}
        far={100}
      />

      {/* Vase mesh */}
      <VaseMesh />

      {/* Camera controls */}
      <OrbitControls
        target={[0, 60, 0]}
        enableDamping
        dampingFactor={0.1}
        minDistance={50}
        maxDistance={500}
        maxPolarAngle={Math.PI * 0.85}
      />
    </>
  );
}

export function ViewportCanvas() {
  return (
    <Canvas
      camera={{ position: [0, 80, 200], fov: 45, near: 0.1, far: 2000 }}
      gl={{ antialias: true, alpha: false }}
      dpr={[1, 2]}
      className="touch-none"
    >
      <Scene />
    </Canvas>
  );
}
