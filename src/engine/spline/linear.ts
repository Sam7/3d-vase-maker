import type { Vec2 } from "../types";

/**
 * Linear interpolation between consecutive control points.
 * Returns evenly spaced samples along the polyline.
 *
 * For N control points, there are (N-1) segments, yielding
 * (N-1)*samplesPerSegment + 1 output points.
 */
export function evaluateLinear(controlPoints: Vec2[], samplesPerSegment: number): Vec2[] {
  if (controlPoints.length === 0) return [];
  if (controlPoints.length === 1) return [{ ...controlPoints[0] }];
  if (samplesPerSegment < 1) samplesPerSegment = 1;

  const result: Vec2[] = [];
  const n = controlPoints.length;

  for (let i = 0; i < n - 1; i++) {
    const a = controlPoints[i];
    const b = controlPoints[i + 1];

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      result.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    }
  }

  // Add the final control point
  result.push({ ...controlPoints[n - 1] });

  return result;
}
