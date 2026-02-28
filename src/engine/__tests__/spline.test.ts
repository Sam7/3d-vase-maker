import { describe, it, expect } from "vitest";
import { catmullRomPoint, evaluateCatmullRom } from "../spline/catmull-rom";
import { evaluateLinear } from "../spline/linear";
import { evaluateSpline, splineToProfile } from "../spline/evaluate";
import type { Vec2 } from "../types";

// ─── Catmull-Rom Tests ──────────────────────────────────────────

describe("catmullRomPoint", () => {
  it("returns p1 when t=0", () => {
    const p0 = { x: 0, y: 0 };
    const p1 = { x: 10, y: 10 };
    const p2 = { x: 20, y: 20 };
    const p3 = { x: 30, y: 30 };
    const result = catmullRomPoint(p0, p1, p2, p3, 0);
    expect(result.x).toBeCloseTo(10);
    expect(result.y).toBeCloseTo(10);
  });

  it("returns p2 when t=1", () => {
    const p0 = { x: 0, y: 0 };
    const p1 = { x: 10, y: 10 };
    const p2 = { x: 20, y: 20 };
    const p3 = { x: 30, y: 30 };
    const result = catmullRomPoint(p0, p1, p2, p3, 1);
    expect(result.x).toBeCloseTo(20);
    expect(result.y).toBeCloseTo(20);
  });

  it("returns midpoint for collinear points at t=0.5", () => {
    const p0 = { x: 0, y: 0 };
    const p1 = { x: 10, y: 10 };
    const p2 = { x: 20, y: 20 };
    const p3 = { x: 30, y: 30 };
    const result = catmullRomPoint(p0, p1, p2, p3, 0.5);
    expect(result.x).toBeCloseTo(15);
    expect(result.y).toBeCloseTo(15);
  });
});

describe("evaluateCatmullRom", () => {
  it("returns empty array for empty input", () => {
    expect(evaluateCatmullRom([], 10)).toEqual([]);
  });

  it("returns single point for single input", () => {
    const result = evaluateCatmullRom([{ x: 5, y: 5 }], 10);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ x: 5, y: 5 });
  });

  it("returns correct number of points for two control points", () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    const result = evaluateCatmullRom(pts, 10);
    // 1 segment * 10 samples + 1 endpoint = 11
    expect(result).toHaveLength(11);
  });

  it("passes through all control points", () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 10, y: 20 },
      { x: 20, y: 10 },
      { x: 30, y: 30 },
    ];
    const result = evaluateCatmullRom(pts, 20);

    // First point
    expect(result[0].x).toBeCloseTo(0);
    expect(result[0].y).toBeCloseTo(0);

    // Second point (at sample index 20)
    expect(result[20].x).toBeCloseTo(10);
    expect(result[20].y).toBeCloseTo(20);

    // Third point (at sample index 40)
    expect(result[40].x).toBeCloseTo(20);
    expect(result[40].y).toBeCloseTo(10);

    // Last point
    const last = result[result.length - 1];
    expect(last.x).toBeCloseTo(30);
    expect(last.y).toBeCloseTo(30);
  });

  it("clamps samplesPerSegment to at least 1", () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    const result = evaluateCatmullRom(pts, 0);
    // Should treat as 1 sample per segment: 1 + 1 = 2
    expect(result).toHaveLength(2);
  });
});

// ─── Linear Interpolation Tests ─────────────────────────────────

describe("evaluateLinear", () => {
  it("returns empty array for empty input", () => {
    expect(evaluateLinear([], 10)).toEqual([]);
  });

  it("returns single point for single input", () => {
    const result = evaluateLinear([{ x: 5, y: 5 }], 10);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ x: 5, y: 5 });
  });

  it("returns correct number of points", () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    const result = evaluateLinear(pts, 10);
    expect(result).toHaveLength(11);
  });

  it("produces straight line segments", () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    const result = evaluateLinear(pts, 4);
    // Sample at t=0.5 should be (5, 5)
    expect(result[2].x).toBeCloseTo(5);
    expect(result[2].y).toBeCloseTo(5);
  });

  it("passes through all control points", () => {
    const pts: Vec2[] = [
      { x: 0, y: 0 },
      { x: 10, y: 5 },
      { x: 20, y: 15 },
    ];
    const result = evaluateLinear(pts, 10);

    expect(result[0]).toEqual({ x: 0, y: 0 });
    expect(result[10].x).toBeCloseTo(10);
    expect(result[10].y).toBeCloseTo(5);
    expect(result[result.length - 1]).toEqual({ x: 20, y: 15 });
  });
});

// ─── Unified Evaluator Tests ────────────────────────────────────

describe("evaluateSpline", () => {
  const pts: Vec2[] = [
    { x: 0, y: 0 },
    { x: 10, y: 10 },
    { x: 20, y: 0 },
  ];

  it("dispatches to catmullRom in curve mode", () => {
    const curveResult = evaluateSpline(pts, "curve", 5);
    const linearResult = evaluateSpline(pts, "linear", 5);
    // Both modes produce the same number of points
    expect(curveResult).toHaveLength(linearResult.length);
    // Curve interpolation should produce smooth intermediate values that
    // differ from linear at most sample points (not at control points)
    let hasDifference = false;
    for (let i = 1; i < curveResult.length - 1; i++) {
      if (
        Math.abs(curveResult[i].x - linearResult[i].x) > 0.001 ||
        Math.abs(curveResult[i].y - linearResult[i].y) > 0.001
      ) {
        hasDifference = true;
        break;
      }
    }
    expect(hasDifference).toBe(true);
  });

  it("defaults samplesPerSegment to 10", () => {
    const result = evaluateSpline(pts, "curve");
    // 2 segments * 10 + 1 = 21
    expect(result).toHaveLength(21);
  });
});

describe("splineToProfile", () => {
  it("converts Vec2 to profile points with clamped radii", () => {
    const pts: Vec2[] = [
      { x: -5, y: 0 }, // Negative should be clamped
      { x: 10, y: 50 },
    ];
    const profile = splineToProfile(pts, "linear", 2);
    expect(profile[0].radius).toBe(0); // Clamped from -5
    expect(profile[0].height).toBe(0);
    expect(profile[profile.length - 1].radius).toBe(10);
    expect(profile[profile.length - 1].height).toBe(50);
  });
});
