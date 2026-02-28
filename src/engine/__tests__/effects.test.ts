import { describe, it, expect } from "vitest";
import { stripEffect } from "../generators/effects/strip";
import { lowPolyEffect } from "../generators/effects/low-poly";
import { generateVaseMesh } from "../generators/pipeline";
import { VASE_DEFAULTS } from "../templates/vase/params";
import { RESOLUTION_PRESETS } from "../types";

describe("stripEffect", () => {
  it("returns valid mesh data", () => {
    const base = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    const result = stripEffect.apply(base, {
      stripStyle: "single",
      stripSpiralAngle: 0,
      stripWidth: 2,
      stripHeight: 2,
      stripDensity: 10,
    });
    expect(result.positions).toBeInstanceOf(Float32Array);
    expect(result.positions.length).toBe(base.positions.length);
  });

  it("modifies some positions (strip cuts)", () => {
    const base = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    const result = stripEffect.apply(base, {
      stripStyle: "single",
      stripWidth: 2,
      stripHeight: 2,
      stripDensity: 10,
    });
    // Some vertices should be scaled inward
    let different = false;
    for (let i = 0; i < base.positions.length; i++) {
      if (Math.abs(result.positions[i] - base.positions[i]) > 0.001) {
        different = true;
        break;
      }
    }
    expect(different).toBe(true);
  });

  it("double strip style also works", () => {
    const base = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    const result = stripEffect.apply(base, {
      stripStyle: "double",
      stripDensity: 10,
    });
    expect(result.positions.length).toBe(base.positions.length);
  });
});

describe("lowPolyEffect", () => {
  it("returns unindexed mesh with flat normals", () => {
    const base = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    const result = lowPolyEffect.apply(base, {});
    const triCount = base.indices.length / 3;
    // Unindexed: 3 vertices per triangle
    expect(result.positions.length).toBe(triCount * 9);
    expect(result.normals.length).toBe(triCount * 9);
    expect(result.indices.length).toBe(triCount * 3);
  });

  it("flat normals: all 3 verts of each triangle have same normal", () => {
    const base = generateVaseMesh(VASE_DEFAULTS, RESOLUTION_PRESETS.editing);
    const result = lowPolyEffect.apply(base, {});
    const triCount = result.indices.length / 3;
    for (let t = 0; t < Math.min(triCount, 20); t++) {
      const n0 = [result.normals[t * 9], result.normals[t * 9 + 1], result.normals[t * 9 + 2]];
      const n1 = [result.normals[t * 9 + 3], result.normals[t * 9 + 4], result.normals[t * 9 + 5]];
      const n2 = [result.normals[t * 9 + 6], result.normals[t * 9 + 7], result.normals[t * 9 + 8]];
      expect(n0[0]).toBeCloseTo(n1[0], 5);
      expect(n0[1]).toBeCloseTo(n1[1], 5);
      expect(n0[2]).toBeCloseTo(n1[2], 5);
      expect(n0[0]).toBeCloseTo(n2[0], 5);
      expect(n0[1]).toBeCloseTo(n2[1], 5);
      expect(n0[2]).toBeCloseTo(n2[2], 5);
    }
  });
});

describe("pipeline with effects", () => {
  it("generates mesh with strip effect", () => {
    const params = { ...VASE_DEFAULTS, effectType: "strip" as const };
    const mesh = generateVaseMesh(params, RESOLUTION_PRESETS.editing);
    expect(mesh.positions.length).toBeGreaterThan(0);
  });

  it("generates mesh with lowPoly effect", () => {
    const params = { ...VASE_DEFAULTS, effectType: "lowPoly" as const };
    const mesh = generateVaseMesh(params, RESOLUTION_PRESETS.editing);
    expect(mesh.positions.length).toBeGreaterThan(0);
  });
});
