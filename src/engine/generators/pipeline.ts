import type { MeshData, ProfilePoint, ResolutionConfig } from "../types";
import type { VaseParams } from "../templates/vase/params";
import { evaluateSpline, splineToProfile } from "../spline";
import { generateBaseSurface } from "./base-surface";
import { generateCrossSection } from "./cross-section";
import { applyTwist } from "./transforms";
import { stripEffect } from "./effects/strip";
import { lowPolyEffect } from "./effects/low-poly";

/**
 * Full generation pipeline: params → MeshData
 *
 * Pipeline stages:
 * 1. Evaluate spline → profile points
 * 2. Generate cross-section radii
 * 3. Generate base surface of revolution
 * 4. Apply transforms (twist)
 * 5. Apply effects (strip, low-poly)
 *
 * Pure function — no React, no side effects.
 */
export function generateVaseMesh(
  params: VaseParams,
  resolution: ResolutionConfig,
): MeshData {
  // Stage 1: Evaluate body profile from control points
  const profile = splineToProfile(
    params.controlPoints,
    params.splineMode,
    resolution.heightSegments + 1,
  );

  // Stage 2: Generate cross-section shape
  const crossSection = generateCrossSection(
    params.crossSectionMode,
    resolution.radialSegments,
    {
      edgeNumber: params.edgeNumber,
      waveOption: params.waveOption,
      waveQuantity: params.waveQuantity,
      waveAmplitude: params.waveAmplitude,
      baseRadius: averageRadius(profile),
    },
  );

  // Stage 3: Generate surface of revolution
  let mesh = generateBaseSurface(profile, resolution, crossSection);

  // Stage 4: Apply transforms
  if (params.transformMode === "twist" && params.twistAngle !== 0) {
    mesh = applyTwist(mesh, params.twistAngle);
  }

  // Stage 5: Apply effects
  if (params.effectType === "strip") {
    mesh = stripEffect.apply(mesh, {
      stripStyle: params.stripStyle,
      stripSpiralAngle: params.stripSpiralAngle,
      stripWidth: params.stripWidth,
      stripHeight: params.stripHeight,
      stripDensity: params.stripDensity,
    });
  } else if (params.effectType === "lowPoly") {
    mesh = lowPolyEffect.apply(mesh, {});
  }

  return mesh;
}

/**
 * Compute average radius for wave amplitude normalization.
 */
function averageRadius(profile: ProfilePoint[]): number {
  if (profile.length === 0) return 25;
  const sum = profile.reduce((acc, p) => acc + p.radius, 0);
  return sum / profile.length;
}
