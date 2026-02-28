"use client";

import * as THREE from "three";

export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial
        color="#1a1a2e"
        roughness={0.9}
        metalness={0}
        side={THREE.FrontSide}
      />
    </mesh>
  );
}
