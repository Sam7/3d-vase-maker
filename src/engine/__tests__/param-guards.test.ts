import { describe, it, expect } from "vitest";
import { validateVaseParams, estimatePolygonCount, isWithinBudget } from "../validation/param-guards";
import { VASE_DEFAULTS, parseVaseParams } from "../templates/vase/params";
import type { VaseParams } from "../templates/vase/params";

describe("validateVaseParams", () => {
  it("validates default params with no errors", () => {
    const result = validateVaseParams(VASE_DEFAULTS);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("errors on fewer than 2 control points", () => {
    const params = { ...VASE_DEFAULTS, controlPoints: [{ x: 10, y: 0 }] };
    const result = validateVaseParams(params);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("At least 2 control points are required.");
  });

  it("errors on negative radii in control points", () => {
    const params = {
      ...VASE_DEFAULTS,
      controlPoints: [
        { x: -5, y: 0 },
        { x: 10, y: 50 },
      ],
    };
    const result = validateVaseParams(params);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("negative radius"))).toBe(true);
  });

  it("warns on flat profile (height < 1mm)", () => {
    const params = {
      ...VASE_DEFAULTS,
      controlPoints: [
        { x: 10, y: 0 },
        { x: 20, y: 0.5 },
      ],
    };
    const result = validateVaseParams(params);
    expect(result.warnings.some((w) => w.includes("flat"))).toBe(true);
  });

  it("warns on twist angle exceeding 360°", () => {
    const params = { ...VASE_DEFAULTS, twistAngle: 500 };
    const result = validateVaseParams(params);
    expect(result.warnings.some((w) => w.includes("360°"))).toBe(true);
  });

  it("warns on wave amplitude exceeding min radius", () => {
    const params: VaseParams = {
      ...VASE_DEFAULTS,
      crossSectionMode: "wave",
      waveAmplitude: 25,
      controlPoints: [
        { x: 20, y: 0 },
        { x: 20, y: 100 },
      ],
    };
    const result = validateVaseParams(params);
    expect(result.warnings.some((w) => w.includes("self-intersect"))).toBe(true);
  });

  it("warns on high strip density", () => {
    const params = { ...VASE_DEFAULTS, effectType: "strip" as const, stripDensity: 80 };
    const result = validateVaseParams(params);
    expect(result.warnings.some((w) => w.includes("density"))).toBe(true);
  });
});

describe("parseVaseParams", () => {
  it("returns defaults when called with empty input", () => {
    const result = parseVaseParams();
    expect(result.crossSectionMode).toBe("default");
    expect(result.edgeNumber).toBe(6);
    expect(result.controlPoints).toHaveLength(4);
  });

  it("applies partial overrides", () => {
    const result = parseVaseParams({ twistAngle: 45 });
    expect(result.twistAngle).toBe(45);
    expect(result.crossSectionMode).toBe("default"); // Other defaults preserved
  });

  it("throws on out-of-range values", () => {
    expect(() => parseVaseParams({ edgeNumber: 1 })).toThrow();
  });
});

describe("estimatePolygonCount", () => {
  it("estimates base poly count without effects", () => {
    const count = estimatePolygonCount(VASE_DEFAULTS, 48, 32);
    expect(count).toBe(48 * 32 * 2); // 3072
  });

  it("increases estimate with strip effect", () => {
    const params = { ...VASE_DEFAULTS, effectType: "strip" as const, stripDensity: 20 };
    const count = estimatePolygonCount(params, 48, 32);
    expect(count).toBeGreaterThan(48 * 32 * 2);
  });
});

describe("isWithinBudget", () => {
  it("returns true for counts within budget", () => {
    expect(isWithinBudget(10_000, "editing")).toBe(true);
  });

  it("returns false for counts exceeding budget", () => {
    expect(isWithinBudget(100_000, "editing")).toBe(false);
  });
});
