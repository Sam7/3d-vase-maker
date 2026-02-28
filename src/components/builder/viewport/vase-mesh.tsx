"use client";

import { useRef, useMemo } from "react";
import * as THREE from "three";
import { useGeometryCacheStore } from "@/stores/geometry-cache";

/**
 * Renders the vase mesh from the geometry cache store.
 * Falls back to a simple lathe geometry placeholder when no generated geometry exists.
 */
export function VaseMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const positions = useGeometryCacheStore((s) => s.positions);
  const normals = useGeometryCacheStore((s) => s.normals);
  const indices = useGeometryCacheStore((s) => s.indices);

  const geometry = useMemo(() => {
    if (positions && normals && indices) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
      geo.setIndex(new THREE.BufferAttribute(indices, 1));
      return geo;
    }

    // Fallback: simple lathe geometry as placeholder
    const points = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(20, 0),
      new THREE.Vector2(30, 30),
      new THREE.Vector2(25, 60),
      new THREE.Vector2(15, 90),
      new THREE.Vector2(22, 110),
      new THREE.Vector2(25, 120),
      new THREE.Vector2(0, 120),
    ];
    return new THREE.LatheGeometry(points, 48);
  }, [positions, normals, indices]);

  return (
    <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color="#8b7355"
        roughness={0.6}
        metalness={0.1}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
