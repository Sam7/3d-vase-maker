import type { VaseParams } from "../templates/vase/params";

/** Maximum allowed polygon budget per resolution tier */
const MAX_POLYGON_BUDGETS = {
  editing: 50_000,
  preview: 200_000,
  final: 500_000,
  export: 2_000_000,
} as const;

export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
}

/**
 * Validates vase parameters for geometric sanity.
 * Returns warnings (recoverable) and errors (would produce invalid geometry).
 */
export function validateVaseParams(params: VaseParams): ValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  // Check control points
  if (params.controlPoints.length < 2) {
    errors.push("At least 2 control points are required.");
  }

  // Check for negative radii in control points
  const negativeRadii = params.controlPoints.filter((p) => p.x < 0);
  if (negativeRadii.length > 0) {
    errors.push(`${negativeRadii.length} control point(s) have negative radius (x < 0).`);
  }

  // Check for zero-height profile
  if (params.controlPoints.length >= 2) {
    const heights = params.controlPoints.map((p) => p.y);
    const minH = Math.min(...heights);
    const maxH = Math.max(...heights);
    if (maxH - minH < 1) {
      warnings.push("Profile height is less than 1mm. Vase will appear flat.");
    }
  }

  // Twist angle warnings
  if (Math.abs(params.twistAngle) > 360) {
    warnings.push("Twist angle exceeds 360°. This may cause self-intersection.");
  }

  // Wave amplitude vs. minimum radius
  if (params.crossSectionMode === "wave") {
    const minRadius = Math.min(...params.controlPoints.map((p) => p.x));
    if (params.waveAmplitude >= minRadius) {
      warnings.push(
        `Wave amplitude (${params.waveAmplitude}mm) exceeds minimum radius (${minRadius}mm). Geometry may self-intersect.`,
      );
    }
  }

  // Strip density warnings
  if (params.effectType === "strip" && params.stripDensity > 50) {
    warnings.push("High strip density (>50) may cause slow generation.");
  }

  // Polygon edge count sanity
  if (params.crossSectionMode === "polygon" && params.edgeNumber < 3) {
    errors.push("Polygon requires at least 3 edges.");
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}

/**
 * Estimates the polygon count for the given parameters and resolution.
 * Used to enforce the budget and warn users before generating.
 */
export function estimatePolygonCount(
  params: VaseParams,
  radialSegments: number,
  heightSegments: number,
): number {
  let polyCount = radialSegments * heightSegments * 2; // Base triangles

  if (params.effectType === "strip") {
    // Strip adds additional geometry proportional to density
    polyCount += params.stripDensity * radialSegments * 2;
  }

  return polyCount;
}

/**
 * Checks if the estimated polygon count is within budget for the given tier.
 */
export function isWithinBudget(
  polyCount: number,
  tier: keyof typeof MAX_POLYGON_BUDGETS,
): boolean {
  return polyCount <= MAX_POLYGON_BUDGETS[tier];
}
