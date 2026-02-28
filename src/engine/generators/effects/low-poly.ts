import type { MeshData, SurfaceEffect } from "../../types";

/**
 * Low-poly surface effect — reduces apparent smoothness by
 * computing flat face normals instead of smooth vertex normals.
 *
 * This doesn't change vertex positions but recalculates normals
 * so each triangle face appears flat.
 */
export const lowPolyEffect: SurfaceEffect = {
  name: "lowPoly",
  apply(mesh: MeshData): MeshData {
    const { positions, indices, uvs } = mesh;
    const triCount = indices.length / 3;

    // Create new arrays (unindexed — each triangle gets its own vertices)
    const newPositions = new Float32Array(triCount * 3 * 3);
    const newNormals = new Float32Array(triCount * 3 * 3);
    const newUvs = new Float32Array(triCount * 3 * 2);
    const newIndices = new Uint32Array(triCount * 3);

    for (let t = 0; t < triCount; t++) {
      const ia = indices[t * 3];
      const ib = indices[t * 3 + 1];
      const ic = indices[t * 3 + 2];

      // Copy positions
      for (let k = 0; k < 3; k++) {
        newPositions[t * 9 + k] = positions[ia * 3 + k];
        newPositions[t * 9 + 3 + k] = positions[ib * 3 + k];
        newPositions[t * 9 + 6 + k] = positions[ic * 3 + k];
      }

      // Copy UVs
      for (let k = 0; k < 2; k++) {
        newUvs[t * 6 + k] = uvs[ia * 2 + k];
        newUvs[t * 6 + 2 + k] = uvs[ib * 2 + k];
        newUvs[t * 6 + 4 + k] = uvs[ic * 2 + k];
      }

      // Compute flat face normal
      const ax = newPositions[t * 9],
        ay = newPositions[t * 9 + 1],
        az = newPositions[t * 9 + 2];
      const bx = newPositions[t * 9 + 3],
        by = newPositions[t * 9 + 4],
        bz = newPositions[t * 9 + 5];
      const cx = newPositions[t * 9 + 6],
        cy = newPositions[t * 9 + 7],
        cz = newPositions[t * 9 + 8];

      const e1x = bx - ax,
        e1y = by - ay,
        e1z = bz - az;
      const e2x = cx - ax,
        e2y = cy - ay,
        e2z = cz - az;

      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      // All 3 vertices of this face share the same flat normal
      for (let v = 0; v < 3; v++) {
        newNormals[t * 9 + v * 3] = nx;
        newNormals[t * 9 + v * 3 + 1] = ny;
        newNormals[t * 9 + v * 3 + 2] = nz;
      }

      // Sequential indices
      newIndices[t * 3] = t * 3;
      newIndices[t * 3 + 1] = t * 3 + 1;
      newIndices[t * 3 + 2] = t * 3 + 2;
    }

    return {
      positions: newPositions,
      normals: newNormals,
      indices: newIndices,
      uvs: newUvs,
    };
  },
};
