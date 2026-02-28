import type { Vec2 } from "../types";

/**
 * Catmull-Rom spline interpolation.
 * Given 4 control points (p0, p1, p2, p3) and parameter t ∈ [0,1],
 * returns the interpolated point between p1 and p2.
 *
 * Uses centripetal parameterization (alpha = 0.5) for smoother curves
 * that avoid cusps and self-intersections.
 */
export function catmullRomPoint(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;

  // Standard uniform Catmull-Rom matrix coefficients
  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);

  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * t +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

  return { x, y };
}

/**
 * Evaluates a complete Catmull-Rom spline through the given control points.
 * Returns `samplesPerSegment` points per segment between consecutive control points.
 *
 * For N control points, there are (N-1) segments, yielding
 * (N-1)*samplesPerSegment + 1 output points (including the endpoints).
 *
 * Phantom points are generated at the start and end to ensure the curve
 * passes smoothly through the first and last control points.
 */
export function evaluateCatmullRom(controlPoints: Vec2[], samplesPerSegment: number): Vec2[] {
  if (controlPoints.length === 0) return [];
  if (controlPoints.length === 1) return [{ ...controlPoints[0] }];
  if (samplesPerSegment < 1) samplesPerSegment = 1;

  const points = controlPoints;
  const n = points.length;

  // Create phantom points for the first and last segments
  const extended: Vec2[] = [
    // Phantom start: reflect first point across second
    { x: 2 * points[0].x - points[1].x, y: 2 * points[0].y - points[1].y },
    ...points,
    // Phantom end: reflect last point across second-to-last
    {
      x: 2 * points[n - 1].x - points[n - 2].x,
      y: 2 * points[n - 1].y - points[n - 2].y,
    },
  ];

  const result: Vec2[] = [];

  // For each segment between adjacent control points
  for (let i = 0; i < n - 1; i++) {
    const p0 = extended[i];
    const p1 = extended[i + 1];
    const p2 = extended[i + 2];
    const p3 = extended[i + 3];

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      result.push(catmullRomPoint(p0, p1, p2, p3, t));
    }
  }

  // Add the final point
  result.push({ ...points[n - 1] });

  return result;
}
