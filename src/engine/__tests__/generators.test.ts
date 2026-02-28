import { describe, it, expect } from "vitest";
import {
  generateBaseSurface,
  resampleProfile,
} from "../generators/base-surface";
import { generateCrossSection } from "../generators/cross-section";
import { applyTwist } from "../generators/transforms";
import { generateVaseMesh } from "../generators/pipeline";
import { VASE_DEFAULTS } from "../templates/vase/params";
import { RESOLUTION_PRESETS } from "../types";
import type { ProfilePoint } from "../types";

// ─── resampleProfile ────────────────────────────────────────────

describe("resampleProfile", () => {
  it("resamples 4 points to 17 evenly-spaced points", () => {
    const profile: ProfilePoint[] = [
      { radius: 20, height: 0 },
      { radius: 30, height: 40 },
      { radius: 15, height: 80 },
      { radius: 25, height: 120 },
    ];
    const result = resampleProfile(profile, 17);
    expect(result).toHaveLength(17);
    // First and last should match endpoints
    expect(result[0].height).toBeCloseTo(0);
    expect(result[0].radius).toBeCloseTo(20);
    expect(result[16].height).toBeCloseTo(120);
    expect(result[16].radius).toBeCloseTo(25);
  });

  it("handles a 2-point profile", () => {
    const profile: ProfilePoint[] = [
      { radius: 10, height: 0 },
      { radius: 30, height: 100 },
    ];
    const result = resampleProfile(profile, 5);
    expect(result).toHaveLength(5);
    expect(result[2].height).toBeCloseTo(50);
    expect(result[2].radius).toBeCloseTo(20);
  });

  it("throws for less than 2 points", () => {
    expect(() => resampleProfile([{ radius: 10, height: 0 }], 5)).toThrow();
  });

  it("handles unsorted points by sorting", () => {
    const profile: ProfilePoint[] = [
      { radius: 30, height: 100 },
      { radius: 10, height: 0 },
    ];
    const result = resampleProfile(profile, 3);
    expect(result[0].radius).toBeCloseTo(10);
    expect(result[2].radius).toBeCloseTo(30);
  });
});

// ─── generateBaseSurface ────────────────────────────────────────

describe("generateBaseSurface", () => {
  const profile: ProfilePoint[] = [
    { radius: 20, height: 0 },
    { radius: 30, height: 60 },
    { radius: 20, height: 120 },
  ];
  const resolution = { radialSegments: 12, heightSegments: 8 };

  it("produces valid MeshData arrays", () => {
    const mesh = generateBaseSurface(profile, resolution);
    expect(mesh.positions).toBeInstanceOf(Float32Array);
    expect(mesh.normals).toBeInstanceOf(Float32Array);
    expect(mesh.indices).toBeInstanceOf(Uint32Array);
    expect(mesh.uvs).toBeInstanceOf(Float32Array);
  });

  it("has correct vertex count", () => {
    const mesh = generateBaseSurface(profile, resolution);
    const expectedVerts = (8 + 1) * (12 + 1); // (heightSegs+1) * (radialSegs+1)
    expect(mesh.positions.length).toBe(expectedVerts * 3);
    expect(mesh.normals.length).toBe(expectedVerts * 3);
    expect(mesh.uvs.length).toBe(expectedVerts * 2);
  });

  it("has correct triangle count", () => {
    const mesh = generateBaseSurface(profile, resolution);
    const expectedQuads = 8 * 12;
    expect(mesh.indices.length).toBe(expectedQuads * 6); // 2 triangles per quad
  });

  it("normals have unit length", () => {
    const mesh = generateBaseSurface(profile, resolution);
    const vertCount = mesh.positions.length / 3;
    for (let i = 0; i < vertCount; i++) {
      const nx = mesh.normals[i * 3];
      const ny = mesh.normals[i * 3 + 1];
      const nz = mesh.normals[i * 3 + 2];
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      expect(len).toBeCloseTo(1.0, 2);
    }
  });

  it("uses cross-section radii when provided", () => {
    // Square-ish cross section
    const csRadii = [1, 0.7, 1, 0.7, 1, 0.7, 1, 0.7, 1, 0.7, 1, 0.7];
    const mesh = generateBaseSurface(profile, resolution, csRadii);
    expect(mesh.positions.length).toBeGreaterThan(0);
  });
});

// ─── generateCrossSection ───────────────────────────────────────

describe("generateCrossSection", () => {
  it("default mode returns all 1.0s", () => {
    const radii = generateCrossSection("default", 24);
    expect(radii).toHaveLength(24);
    expect(radii.every((r) => r === 1.0)).toBe(true);
  });

  it("polygon mode has periodic structure", () => {
    const radii = generateCrossSection("polygon", 48, { edgeNumber: 6 });
    expect(radii).toHaveLength(48);
    // Should have values ≤ 1.0 (inscribed polygon)
    expect(radii.some((r) => r < 1.0)).toBe(true);
    // Should have periodic peaks at vertices
    const period = 48 / 6;
    expect(radii[0]).toBeCloseTo(radii[Math.round(period)], 1);
  });

  it("wave mode creates sinusoidal variation", () => {
    const radii = generateCrossSection("wave", 48, {
      waveQuantity: 6,
      waveAmplitude: 5,
      baseRadius: 25,
      waveOption: "smooth",
    });
    expect(radii).toHaveLength(48);
    const hasAbove = radii.some((r) => r > 1.0);
    const hasBelow = radii.some((r) => r < 1.0);
    expect(hasAbove).toBe(true);
    expect(hasBelow).toBe(true);
  });

  it("wave with zero amplitude produces all 1.0", () => {
    const radii = generateCrossSection("wave", 24, {
      waveAmplitude: 0,
      baseRadius: 25,
    });
    expect(radii.every((r) => Math.abs(r - 1.0) < 0.001)).toBe(true);
  });
});

// ─── applyTwist ─────────────────────────────────────────────────

describe("applyTwist", () => {
  it("does not modify mesh with zero twist", () => {
    const positions = new Float32Array([10, 0, 0, 10, 50, 0, 10, 100, 0]);
    const normals = new Float32Array([1, 0, 0, 1, 0, 0, 1, 0, 0]);
    const mesh = {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      indices: new Uint32Array([0, 1, 2]),
      uvs: new Float32Array([0, 0, 0, 0.5, 0, 1]),
    };
    applyTwist(mesh, 0);
    expect(mesh.positions[0]).toBeCloseTo(10);
    expect(mesh.positions[2]).toBeCloseTo(0);
  });

  it("rotates top vertex by twist angle", () => {
    const mesh = {
      positions: new Float32Array([10, 0, 0, 10, 100, 0]),
      normals: new Float32Array([1, 0, 0, 1, 0, 0]),
      indices: new Uint32Array([0, 1, 0]),
      uvs: new Float32Array([0, 0, 0, 1]),
    };
    applyTwist(mesh, 90);
    // Bottom vertex (y=0) should be unchanged
    expect(mesh.positions[0]).toBeCloseTo(10);
    expect(mesh.positions[2]).toBeCloseTo(0);
    // Top vertex (y=100) should be rotated 90 degrees
    expect(mesh.positions[3]).toBeCloseTo(0, 0);
    expect(mesh.positions[5]).toBeCloseTo(10, 0);
  });

  it("preserves Y coordinates", () => {
    const mesh = {
      positions: new Float32Array([10, 0, 0, 10, 50, 0, 10, 100, 0]),
      normals: new Float32Array([1, 0, 0, 1, 0, 0, 1, 0, 0]),
      indices: new Uint32Array([0, 1, 2]),
      uvs: new Float32Array([0, 0, 0, 0.5, 0, 1]),
    };
    applyTwist(mesh, 180);
    expect(mesh.positions[1]).toBe(0);
    expect(mesh.positions[4]).toBe(50);
    expect(mesh.positions[7]).toBe(100);
  });
});

// ─── generateVaseMesh (pipeline) ────────────────────────────────

describe("generateVaseMesh", () => {
  it("generates mesh from default params at editing resolution", () => {
    const mesh = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    expect(mesh.positions.length).toBeGreaterThan(0);
    expect(mesh.normals.length).toBe(mesh.positions.length);
    expect(mesh.indices.length).toBeGreaterThan(0);
  });

  it("generates mesh at preview resolution", () => {
    const mesh = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.preview);
    const editMesh = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    // Higher resolution should have more vertices
    expect(mesh.positions.length).toBeGreaterThan(editMesh.positions.length);
  });

  it("generates mesh with polygon cross-section", () => {
    const params = { ...VASE_DEFAULTS, crossSectionMode: "polygon" as const, edgeNumber: 6 };
    const mesh = generateVaseMesh(params, RESOLUTION_PRESETS.editing);
    expect(mesh.positions.length).toBeGreaterThan(0);
  });

  it("generates mesh with wave cross-section", () => {
    const params = {
      ...VASE_DEFAULTS,
      crossSectionMode: "wave" as const,
      waveQuantity: 8,
      waveAmplitude: 10,
    };
    const mesh = generateVaseMesh(params, RESOLUTION_PRESETS.editing);
    expect(mesh.positions.length).toBeGreaterThan(0);
  });

  it("generates mesh with twist transform", () => {
    const params = {
      ...VASE_DEFAULTS,
      transformMode: "twist" as const,
      twistAngle: 180,
    };
    const mesh = generateVaseMesh(params, RESOLUTION_PRESETS.editing);
    expect(mesh.positions.length).toBeGreaterThan(0);
  });

  it("produces no NaN values in positions", () => {
    const mesh = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    for (let i = 0; i < mesh.positions.length; i++) {
      expect(isNaN(mesh.positions[i])).toBe(false);
    }
  });

  it("produces no NaN values in normals", () => {
    const mesh = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    for (let i = 0; i < mesh.normals.length; i++) {
      expect(isNaN(mesh.normals[i])).toBe(false);
    }
  });
});
