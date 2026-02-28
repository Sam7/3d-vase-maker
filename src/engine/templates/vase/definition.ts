import type { TemplateDefinition } from "../../types";
import { VASE_DEFAULTS, VASE_PARAM_SCHEMA } from "./params";
import { VASE_PRESETS } from "./presets";

/**
 * The Vase template definition.
 * Stages and effects are populated when the generator pipeline is implemented (Phase 6).
 * The schema and presets are complete and drive the UI from Phase 4 onward.
 */
export const vaseTemplate: TemplateDefinition = {
  id: "vase",
  name: "Vase",
  description: "Parametric vase with customizable cross-section, body profile, transforms, and surface effects.",
  schema: VASE_PARAM_SCHEMA,
  defaults: VASE_DEFAULTS as unknown as Record<string, unknown>,
  presets: VASE_PRESETS,
  stages: [], // Populated in Phase 6 (geometry engine)
  effects: [], // Populated in Phase 10 (surface effects)
};
