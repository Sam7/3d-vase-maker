import type { MeshData } from "../types";

/**
 * Apply a twist transform to mesh geometry.
 * Rotates vertices around the Y axis proportional to their height.
 *
 * @param mesh - Input mesh data (mutated in place for performance)
 * @param twistAngle - Total twist in degrees over the full height
 * @param minY - Minimum Y coordinate of the mesh
 * @param maxY - Maximum Y coordinate of the mesh
 */
export function applyTwist(
  mesh: MeshData,
  twistAngle: number,
  minY?: number,
  maxY?: number,
): MeshData {
  if (twistAngle === 0) return mesh;

  const { positions, normals } = mesh;
  const vertCount = positions.length / 3;

  // Find Y range if not provided
  let yMin = minY ?? Infinity;
  let yMax = maxY ?? -Infinity;

  if (minY === undefined || maxY === undefined) {
    for (let i = 0; i < vertCount; i++) {
      const y = positions[i * 3 + 1];
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
  }

  const yRange = yMax - yMin;
  if (yRange === 0) return mesh;

  const twistRad = (twistAngle * Math.PI) / 180;

  for (let i = 0; i < vertCount; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];

    const t = (y - yMin) / yRange;
    const angle = t * twistRad;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Rotate XZ around Y axis
    positions[i * 3] = x * cos - z * sin;
    positions[i * 3 + 2] = x * sin + z * cos;

    // Rotate normals too
    const nx = normals[i * 3];
    const nz = normals[i * 3 + 2];
    normals[i * 3] = nx * cos - nz * sin;
    normals[i * 3 + 2] = nx * sin + nz * cos;
  }

  return mesh;
}
