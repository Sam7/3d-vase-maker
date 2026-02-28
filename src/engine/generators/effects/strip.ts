import type { MeshData, SurfaceEffect } from "../../types";

interface StripParams {
  stripStyle: "single" | "double";
  stripSpiralAngle: number;
  stripWidth: number;
  stripHeight: number;
  stripDensity: number;
}

/**
 * Strip surface effect — carves spiral/horizontal strips into the mesh
 * by multiplying vertex positions by a mask based on UV coordinates.
 *
 * Strategy pattern implementation of SurfaceEffect.
 */
export const stripEffect: SurfaceEffect = {
  name: "strip",
  apply(mesh: MeshData, params: Record<string, unknown>): MeshData {
    const {
      stripStyle = "single",
      stripSpiralAngle = 0,
      stripWidth = 2,
      stripHeight = 2,
      stripDensity = 10,
    } = params as Partial<StripParams>;

    const { positions, normals, uvs } = mesh;
    const vertCount = positions.length / 3;

    // Work on copies to avoid mutating the original
    const newPositions = new Float32Array(positions);
    const newNormals = new Float32Array(normals);

    const spiralRadians = (stripSpiralAngle * Math.PI) / 180;
    const stripPeriod = 1 / Math.max(1, stripDensity);
    const stripFraction = stripWidth / (stripWidth + stripHeight);

    for (let i = 0; i < vertCount; i++) {
      const u = uvs[i * 2];
      const v = uvs[i * 2 + 1];

      // Compute strip coordinate (with spiral offset)
      const stripCoord = v + u * Math.tan(spiralRadians) * 0.5;
      const normalizedCoord = ((stripCoord % stripPeriod) + stripPeriod) % stripPeriod;
      const inStrip = normalizedCoord / stripPeriod < stripFraction;

      // For double style, add a second offset pattern
      let inStrip2 = false;
      if (stripStyle === "double") {
        const offset = stripPeriod * 0.5;
        const coord2 = stripCoord + offset;
        const norm2 = ((coord2 % stripPeriod) + stripPeriod) % stripPeriod;
        inStrip2 = norm2 / stripPeriod < stripFraction * 0.5;
      }

      if (inStrip || inStrip2) {
        // Push vertex inward (80% of original distance)
        const scale = 0.8;
        newPositions[i * 3] *= scale;
        newPositions[i * 3 + 2] *= scale;
      }
    }

    return {
      positions: newPositions,
      normals: newNormals,
      indices: mesh.indices,
      uvs: mesh.uvs,
    };
  },
};
