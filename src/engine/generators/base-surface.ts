import type { ProfilePoint, MeshData, ResolutionConfig } from "../types";

/**
 * Generates a surface of revolution from a profile curve.
 *
 * The profile defines radius vs height; this function sweeps it around
 * the Y axis to produce a closed mesh with indexed triangles.
 *
 * Pure function — no side effects, no React.
 */
export function generateBaseSurface(
  profile: ProfilePoint[],
  resolution: ResolutionConfig,
  crossSectionRadii?: number[],
): MeshData {
  const { radialSegments, heightSegments } = resolution;

  // Resample profile to heightSegments+1 evenly spaced points
  const sampledProfile = resampleProfile(profile, heightSegments + 1);

  // If cross section radii provided, use them; otherwise use a circle
  const csRadii = crossSectionRadii ?? generateCircleRadii(radialSegments);
  const csCount = csRadii.length;

  const vertexCount = (heightSegments + 1) * (csCount + 1);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  // Generate vertices
  for (let h = 0; h <= heightSegments; h++) {
    const { radius, height } = sampledProfile[h];
    const v = h / heightSegments;

    for (let r = 0; r <= csCount; r++) {
      const u = r / csCount;
      const angle = u * Math.PI * 2;

      // Cross-section radius modulator (wraps around)
      const csRadius = csRadii[r % csCount];
      const effectiveRadius = radius * csRadius;

      const x = effectiveRadius * Math.cos(angle);
      const z = effectiveRadius * Math.sin(angle);
      const y = height;

      const idx = h * (csCount + 1) + r;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      // Approximate normal (outward from axis)
      const nx = Math.cos(angle) * csRadius;
      const nz = Math.sin(angle) * csRadius;
      const len = Math.sqrt(nx * nx + nz * nz) || 1;

      normals[idx * 3] = nx / len;
      normals[idx * 3 + 1] = 0;
      normals[idx * 3 + 2] = nz / len;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  // Generate indices (two triangles per quad)
  const quadCount = heightSegments * csCount;
  const indices = new Uint32Array(quadCount * 6);
  let indexOffset = 0;

  for (let h = 0; h < heightSegments; h++) {
    for (let r = 0; r < csCount; r++) {
      const a = h * (csCount + 1) + r;
      const b = a + 1;
      const c = (h + 1) * (csCount + 1) + r;
      const d = c + 1;

      indices[indexOffset++] = a;
      indices[indexOffset++] = c;
      indices[indexOffset++] = b;

      indices[indexOffset++] = b;
      indices[indexOffset++] = c;
      indices[indexOffset++] = d;
    }
  }

  // Recompute smooth normals from face normals
  computeSmoothNormals(positions, indices, normals);

  return { positions, normals, indices, uvs };
}

/**
 * Resample a profile to N evenly-spaced points along the height axis.
 */
export function resampleProfile(
  profile: ProfilePoint[],
  count: number,
): ProfilePoint[] {
  if (profile.length < 2) {
    throw new Error("Profile must have at least 2 points");
  }

  // Sort by height
  const sorted = [...profile].sort((a, b) => a.height - b.height);
  const minH = sorted[0].height;
  const maxH = sorted[sorted.length - 1].height;
  const range = maxH - minH;

  if (range === 0) {
    return Array.from({ length: count }, () => ({ ...sorted[0] }));
  }

  const result: ProfilePoint[] = [];

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const targetH = minH + t * range;

    // Find the two bracketing points
    let lo = 0;
    for (let j = 1; j < sorted.length; j++) {
      if (sorted[j].height >= targetH) {
        lo = j - 1;
        break;
      }
      lo = j - 1;
    }
    const hi = Math.min(lo + 1, sorted.length - 1);

    if (lo === hi) {
      result.push({ radius: sorted[lo].radius, height: targetH });
    } else {
      const segRange = sorted[hi].height - sorted[lo].height;
      const localT = segRange === 0 ? 0 : (targetH - sorted[lo].height) / segRange;
      const radius = sorted[lo].radius + localT * (sorted[hi].radius - sorted[lo].radius);
      result.push({ radius, height: targetH });
    }
  }

  return result;
}

/**
 * Generate a unit circle's radial modulation factors (all 1.0 = perfect circle).
 */
function generateCircleRadii(segments: number): number[] {
  return Array.from({ length: segments }, () => 1.0);
}

/**
 * Compute smooth vertex normals from face normals via area-weighted averaging.
 */
function computeSmoothNormals(
  positions: Float32Array,
  indices: Uint32Array,
  normals: Float32Array,
): void {
  // Clear normals
  normals.fill(0);

  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i];
    const ib = indices[i + 1];
    const ic = indices[i + 2];

    const ax = positions[ia * 3],
      ay = positions[ia * 3 + 1],
      az = positions[ia * 3 + 2];
    const bx = positions[ib * 3],
      by = positions[ib * 3 + 1],
      bz = positions[ib * 3 + 2];
    const cx = positions[ic * 3],
      cy = positions[ic * 3 + 1],
      cz = positions[ic * 3 + 2];

    // Edge vectors
    const e1x = bx - ax,
      e1y = by - ay,
      e1z = bz - az;
    const e2x = cx - ax,
      e2y = cy - ay,
      e2z = cz - az;

    // Cross product (area-weighted face normal)
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;

    // Accumulate onto each vertex
    for (const idx of [ia, ib, ic]) {
      normals[idx * 3] += nx;
      normals[idx * 3 + 1] += ny;
      normals[idx * 3 + 2] += nz;
    }
  }

  // Normalize
  const vertCount = normals.length / 3;
  for (let i = 0; i < vertCount; i++) {
    const nx = normals[i * 3];
    const ny = normals[i * 3 + 1];
    const nz = normals[i * 3 + 2];
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    normals[i * 3] = nx / len;
    normals[i * 3 + 1] = ny / len;
    normals[i * 3 + 2] = nz / len;
  }
}
