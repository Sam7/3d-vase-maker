// ─── Core Geometry Types ────────────────────────────────────────

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProfilePoint {
  /** Radius from center axis (mm) */
  radius: number;
  /** Height along Y axis (mm) */
  height: number;
}

// ─── Mesh Output ────────────────────────────────────────────────

export interface MeshData {
  /** Flat array of vertex positions [x,y,z, x,y,z, ...] */
  positions: Float32Array;
  /** Flat array of normals [nx,ny,nz, ...] */
  normals: Float32Array;
  /** Triangle index buffer */
  indices: Uint32Array;
  /** UV coordinates [u,v, u,v, ...] */
  uvs: Float32Array;
}

// ─── Resolution Tiers ───────────────────────────────────────────

export type ResolutionTier = "editing" | "preview" | "final" | "export";

export interface ResolutionConfig {
  radialSegments: number;
  heightSegments: number;
}

export const RESOLUTION_PRESETS: Record<ResolutionTier, ResolutionConfig> = {
  editing: { radialSegments: 24, heightSegments: 16 },
  preview: { radialSegments: 48, heightSegments: 32 },
  final: { radialSegments: 96, heightSegments: 64 },
  export: { radialSegments: 192, heightSegments: 128 },
};

// ─── Param Schema Types ─────────────────────────────────────────

export type ParamControlType = "slider" | "toggle" | "action";

export interface ParamField {
  key: string;
  label: string;
  type: ParamControlType;
  group: string;
  /** For sliders */
  min?: number;
  max?: number;
  step?: number;
  /** For toggles */
  options?: { label: string; value: string }[];
  /** Show this field only when condition is met */
  visibleWhen?: { field: string; value: string | number | boolean };
  /** For action type (e.g., "Draw It >") */
  actionLabel?: string;
}

export interface ParamGroup {
  key: string;
  label: string;
  fields: ParamField[];
}

export interface ParamSchema {
  groups: ParamGroup[];
}

// ─── Cross Section Types ────────────────────────────────────────

export type CrossSectionMode = "default" | "polygon" | "wave" | "draw" | "freeShape";

export type WaveOption = "smooth" | "straight";

// ─── Surface Effect Types ───────────────────────────────────────

export type EffectType = "none" | "strip" | "voronoi" | "lowPoly";

export type StripStyle = "single" | "double";

// ─── Transform Types ────────────────────────────────────────────

export type TransformMode = "none" | "twist";

// ─── Vase Mode Types ────────────────────────────────────────────

export type VaseMode = "normal" | "spiral";

// ─── Spline Types ───────────────────────────────────────────────

export type SplineMode = "curve" | "linear";

// ─── Template Definition ────────────────────────────────────────

export interface GeneratorStage {
  name: string;
  execute: (mesh: MeshData, params: Record<string, unknown>) => MeshData;
}

/** Strategy interface for surface effects */
export interface SurfaceEffect {
  name: EffectType;
  apply: (mesh: MeshData, params: Record<string, unknown>) => MeshData;
}

export interface TemplatePreset {
  id: string;
  name: string;
  thumbnail?: string;
  params: Record<string, unknown>;
}

export interface TemplateDefinition {
  id: string;
  name: string;
  description: string;
  thumbnail?: string;
  schema: ParamSchema;
  defaults: Record<string, unknown>;
  presets: TemplatePreset[];
  stages: GeneratorStage[];
  effects: SurfaceEffect[];
}
