import type { Vec2, SplineMode } from "../types";
import { evaluateCatmullRom } from "./catmull-rom";
import { evaluateLinear } from "./linear";

/**
 * Unified spline evaluator. Dispatches to the appropriate interpolation
 * method based on the spline mode.
 *
 * @param controlPoints - Array of 2D control points
 * @param mode - "curve" for Catmull-Rom, "linear" for polyline
 * @param samplesPerSegment - Number of samples between each pair of control points
 * @returns Array of evaluated 2D points along the spline
 */
export function evaluateSpline(
  controlPoints: Vec2[],
  mode: SplineMode,
  samplesPerSegment: number = 10,
): Vec2[] {
  switch (mode) {
    case "curve":
      return evaluateCatmullRom(controlPoints, samplesPerSegment);
    case "linear":
      return evaluateLinear(controlPoints, samplesPerSegment);
    default:
      return evaluateCatmullRom(controlPoints, samplesPerSegment);
  }
}

/**
 * Converts spline control points (in mm, 2D editor space) to profile points
 * suitable for the geometry generator. X maps to radius, Y maps to height.
 */
export function splineToProfile(
  controlPoints: Vec2[],
  mode: SplineMode,
  samples: number = 10,
): { radius: number; height: number }[] {
  const evaluated = evaluateSpline(controlPoints, mode, samples);
  return evaluated.map((p) => ({
    radius: Math.max(0, p.x), // Clamp negative radii
    height: p.y,
  }));
}
