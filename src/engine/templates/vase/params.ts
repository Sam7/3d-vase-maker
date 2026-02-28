import { z } from "zod/v4";
import type { ParamSchema, Vec2 } from "../../types";

// ─── Zod Schema for Vase Parameters ────────────────────────────

export const VaseParamsSchema = z.object({
  // Cross Section
  crossSectionMode: z.enum(["default", "polygon", "wave", "draw", "freeShape"]).default("default"),
  edgeNumber: z.number().min(3).max(64).default(6),
  waveOption: z.enum(["smooth", "straight"]).default("smooth"),
  waveQuantity: z.number().min(1).max(32).default(6),
  waveAmplitude: z.number().min(0).max(50).default(5),

  // Body Shape
  bodyShapeMode: z.enum(["default", "draw"]).default("default"),
  splineMode: z.enum(["curve", "linear"]).default("curve"),
  controlPoints: z
    .array(z.object({ x: z.number(), y: z.number() }))
    .default([
      { x: 20, y: 0 },
      { x: 30, y: 40 },
      { x: 15, y: 80 },
      { x: 25, y: 120 },
    ]),

  // Shape Transform
  transformMode: z.enum(["none", "twist"]).default("none"),
  twistAngle: z.number().min(-720).max(720).default(0),

  // Surface Effects
  effectType: z.enum(["none", "strip", "voronoi", "lowPoly"]).default("none"),
  stripStyle: z.enum(["single", "double"]).default("single"),
  stripSpiralAngle: z.number().min(0).max(360).default(0),
  stripWidth: z.number().min(0.1).max(20).default(2),
  stripHeight: z.number().min(0.1).max(20).default(2),
  stripDensity: z.number().min(1).max(100).default(10),

  // Vase Mode
  vaseMode: z.enum(["normal", "spiral"]).default("normal"),
  vaseModeValue: z.number().min(0).max(100).default(0),
});

export type VaseParams = z.infer<typeof VaseParamsSchema>;

/** Safe parse with defaults for any missing fields */
export function parseVaseParams(input: Partial<VaseParams> = {}): VaseParams {
  return VaseParamsSchema.parse(input);
}

/** Default vase parameters */
export const VASE_DEFAULTS: VaseParams = VaseParamsSchema.parse({});

/** Default control points for the vase body profile */
export const DEFAULT_CONTROL_POINTS: Vec2[] = [
  { x: 20, y: 0 },
  { x: 30, y: 40 },
  { x: 15, y: 80 },
  { x: 25, y: 120 },
];

// ─── UI Schema (drives the inspector panel) ────────────────────

export const VASE_PARAM_SCHEMA: ParamSchema = {
  groups: [
    {
      key: "crossSection",
      label: "Cross Section Shape",
      fields: [
        {
          key: "crossSectionMode",
          label: "Mode",
          type: "toggle",
          group: "crossSection",
          options: [
            { label: "Default", value: "default" },
            { label: "Draw", value: "draw" },
            { label: "Polygon", value: "polygon" },
            { label: "Wave", value: "wave" },
            { label: "Free Shape", value: "freeShape" },
          ],
        },
        {
          key: "edgeNumber",
          label: "Edge Number",
          type: "slider",
          group: "crossSection",
          min: 3,
          max: 64,
          step: 1,
          visibleWhen: { field: "crossSectionMode", value: "polygon" },
        },
        {
          key: "waveOption",
          label: "Wave Option",
          type: "toggle",
          group: "crossSection",
          options: [
            { label: "Smooth", value: "smooth" },
            { label: "Straight", value: "straight" },
          ],
          visibleWhen: { field: "crossSectionMode", value: "wave" },
        },
        {
          key: "waveQuantity",
          label: "Quantity",
          type: "slider",
          group: "crossSection",
          min: 1,
          max: 32,
          step: 1,
          visibleWhen: { field: "crossSectionMode", value: "wave" },
        },
        {
          key: "waveAmplitude",
          label: "Amplitude",
          type: "slider",
          group: "crossSection",
          min: 0,
          max: 50,
          step: 0.5,
          visibleWhen: { field: "crossSectionMode", value: "wave" },
        },
      ],
    },
    {
      key: "bodyShape",
      label: "Body Shape",
      fields: [
        {
          key: "bodyShapeMode",
          label: "Mode",
          type: "toggle",
          group: "bodyShape",
          options: [
            { label: "Default", value: "default" },
            { label: "Draw It >", value: "draw" },
          ],
        },
      ],
    },
    {
      key: "transform",
      label: "Shape Transform",
      fields: [
        {
          key: "transformMode",
          label: "Transform",
          type: "toggle",
          group: "transform",
          options: [
            { label: "None", value: "none" },
            { label: "Twist", value: "twist" },
          ],
        },
        {
          key: "twistAngle",
          label: "Twist Angle",
          type: "slider",
          group: "transform",
          min: -720,
          max: 720,
          step: 1,
          visibleWhen: { field: "transformMode", value: "twist" },
        },
      ],
    },
    {
      key: "surfaceEffects",
      label: "Surface Effects",
      fields: [
        {
          key: "effectType",
          label: "Effect",
          type: "toggle",
          group: "surfaceEffects",
          options: [
            { label: "None", value: "none" },
            { label: "Strip", value: "strip" },
            { label: "Voronoi", value: "voronoi" },
            { label: "Low Poly", value: "lowPoly" },
          ],
        },
        {
          key: "stripStyle",
          label: "Strip Style",
          type: "toggle",
          group: "surfaceEffects",
          options: [
            { label: "Single", value: "single" },
            { label: "Double", value: "double" },
          ],
          visibleWhen: { field: "effectType", value: "strip" },
        },
        {
          key: "stripSpiralAngle",
          label: "Spiral Angle",
          type: "slider",
          group: "surfaceEffects",
          min: 0,
          max: 360,
          step: 1,
          visibleWhen: { field: "effectType", value: "strip" },
        },
        {
          key: "stripWidth",
          label: "Width",
          type: "slider",
          group: "surfaceEffects",
          min: 0.1,
          max: 20,
          step: 0.1,
          visibleWhen: { field: "effectType", value: "strip" },
        },
        {
          key: "stripHeight",
          label: "Height",
          type: "slider",
          group: "surfaceEffects",
          min: 0.1,
          max: 20,
          step: 0.1,
          visibleWhen: { field: "effectType", value: "strip" },
        },
        {
          key: "stripDensity",
          label: "Density",
          type: "slider",
          group: "surfaceEffects",
          min: 1,
          max: 100,
          step: 1,
          visibleWhen: { field: "effectType", value: "strip" },
        },
      ],
    },
    {
      key: "vaseMode",
      label: "Vase Mode",
      fields: [
        {
          key: "vaseMode",
          label: "Mode",
          type: "toggle",
          group: "vaseMode",
          options: [
            { label: "Normal", value: "normal" },
            { label: "Spiral Vase", value: "spiral" },
          ],
        },
        {
          key: "vaseModeValue",
          label: "Spiral Value",
          type: "slider",
          group: "vaseMode",
          min: 0,
          max: 100,
          step: 1,
          visibleWhen: { field: "vaseMode", value: "spiral" },
        },
      ],
    },
  ],
};
