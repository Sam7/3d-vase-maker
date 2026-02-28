import type { CrossSectionMode, WaveOption } from "../types";

/**
 * Generates an array of radial modulation factors for the cross-section.
 *
 * A factor of 1.0 means "original radius"; values > 1 push outward, < 1 inward.
 *
 * @param mode - The cross-section shape mode
 * @param segments - Number of segments around the circumference
 * @param options - Additional options for specific modes
 * @returns Array of radial factors (length = segments)
 */
export function generateCrossSection(
  mode: CrossSectionMode,
  segments: number,
  options?: {
    edgeNumber?: number;
    waveOption?: WaveOption;
    waveQuantity?: number;
    waveAmplitude?: number;
    baseRadius?: number;
  },
): number[] {
  switch (mode) {
    case "polygon":
      return generatePolygonSection(segments, options?.edgeNumber ?? 6);
    case "wave":
      return generateWaveSection(
        segments,
        options?.waveQuantity ?? 6,
        options?.waveAmplitude ?? 5,
        options?.baseRadius ?? 25,
        options?.waveOption ?? "smooth",
      );
    case "default":
    case "draw":
    case "freeShape":
    default:
      return generateCircleSection(segments);
  }
}

/**
 * Perfect circle — all radii equal to 1.0.
 */
function generateCircleSection(segments: number): number[] {
  return Array.from({ length: segments }, () => 1.0);
}

/**
 * Regular polygon inscribed in the circle.
 * Uses the cos of the angular offset from the nearest polygon vertex.
 */
function generatePolygonSection(segments: number, edges: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    // Angular width of one polygon face
    const faceAngle = (Math.PI * 2) / edges;
    // Distance from nearest polygon vertex center-line
    const offset = ((angle % faceAngle) + faceAngle) % faceAngle;
    const halfFace = faceAngle / 2;
    // Factor: at vertex it's 1.0, at edge midpoint it's cos(halfFace)
    const factor = Math.cos(offset - halfFace);
    result.push(factor);
  }
  return result;
}

/**
 * Wave pattern — sinusoidal modulation around the circumference.
 */
function generateWaveSection(
  segments: number,
  quantity: number,
  amplitude: number,
  baseRadius: number,
  option: WaveOption,
): number[] {
  const result: number[] = [];
  const normalizedAmplitude = baseRadius > 0 ? amplitude / baseRadius : 0;

  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2 * quantity;

    let modulation: number;
    if (option === "smooth") {
      modulation = Math.sin(angle);
    } else {
      // "straight" — triangle wave approximation
      const t = (angle / (Math.PI * 2)) % 1;
      modulation = t < 0.5 ? 4 * t - 1 : 3 - 4 * t;
    }

    result.push(1 + normalizedAmplitude * modulation);
  }
  return result;
}
