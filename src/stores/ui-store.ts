import { create } from "zustand";

// ─── UI Store Types ─────────────────────────────────────────────

export type ActiveModal = "templates" | null;
export type ActiveTool = "select" | "pan";
export type ActivePanel = "inspector" | "splineEditor";

export interface UIState {
  activeModal: ActiveModal;
  activeTool: ActiveTool;
  activePanel: ActivePanel;
  selectedControlPointIndex: number | null;
}

export interface UIActions {
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  setActiveTool: (tool: ActiveTool) => void;
  setActivePanel: (panel: ActivePanel) => void;
  setSelectedControlPoint: (index: number | null) => void;
}

export type UIStore = UIState & UIActions;

// ─── Store Creation ─────────────────────────────────────────────

export const useUIStore = create<UIStore>()((set) => ({
  // State
  activeModal: null,
  activeTool: "select",
  activePanel: "inspector",
  selectedControlPointIndex: null,

  // Actions
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),
  setActiveTool: (tool) => set({ activeTool: tool }),
  setActivePanel: (panel) => set({ activePanel: panel }),
  setSelectedControlPoint: (index) => set({ selectedControlPointIndex: index }),
}));
