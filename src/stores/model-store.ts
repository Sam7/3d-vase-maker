import { create } from "zustand";
import { temporal } from "zundo";
import type { VaseParams } from "@/engine/templates/vase/params";
import { VASE_DEFAULTS, parseVaseParams } from "@/engine/templates/vase/params";

// ─── Model Store Types ──────────────────────────────────────────

export interface ModelState {
  /** Current template ID */
  templateId: string;
  /** Current parameters (Zod-validated) */
  params: VaseParams;
  /** Project title */
  projectTitle: string;
}

export interface ModelActions {
  /** Set a single parameter by key */
  setParam: <K extends keyof VaseParams>(key: K, value: VaseParams[K]) => void;
  /** Set multiple parameters at once */
  setParams: (partial: Partial<VaseParams>) => void;
  /** Load a template preset: resets params, clears undo history */
  loadPreset: (presetId: string, presetParams: Partial<VaseParams>) => void;
  /** Reset all params to defaults */
  resetParams: () => void;
  /** Update project title */
  setProjectTitle: (title: string) => void;
}

export type ModelStore = ModelState & ModelActions;

// ─── Store Creation ─────────────────────────────────────────────

export const useModelStore = create<ModelStore>()(
  temporal(
    (set) => ({
      // State
      templateId: "vase",
      params: VASE_DEFAULTS,
      projectTitle: "Vase Draft",

      // Actions
      setParam: (key, value) =>
        set((state) => ({
          params: { ...state.params, [key]: value },
        })),

      setParams: (partial) =>
        set((state) => ({
          params: { ...state.params, ...partial },
        })),

      loadPreset: (presetId, presetParams) => {
        const newParams = parseVaseParams(presetParams);
        set({ params: newParams, templateId: presetId });
        // Clear undo history after loading a preset
        useModelStore.temporal.getState().clear();
      },

      resetParams: () => {
        set({ params: VASE_DEFAULTS });
      },

      setProjectTitle: (title) => set({ projectTitle: title }),
    }),
    {
      // zundo options: only track params and templateId changes
      equality: (pastState, currentState) =>
        pastState.params === currentState.params &&
        pastState.templateId === currentState.templateId,
      // Limit history to 50 steps
      limit: 50,
    },
  ),
);
