import { describe, it, expect, beforeEach } from "vitest";
import { useUIStore } from "../ui-store";

describe("useUIStore", () => {
  beforeEach(() => {
    useUIStore.setState({
      activeModal: null,
      activeTool: "select",
      activePanel: "inspector",
      selectedControlPointIndex: null,
    });
  });

  it("initializes with default state", () => {
    const state = useUIStore.getState();
    expect(state.activeModal).toBeNull();
    expect(state.activeTool).toBe("select");
    expect(state.activePanel).toBe("inspector");
    expect(state.selectedControlPointIndex).toBeNull();
  });

  it("opens and closes modal", () => {
    useUIStore.getState().openModal("templates");
    expect(useUIStore.getState().activeModal).toBe("templates");

    useUIStore.getState().closeModal();
    expect(useUIStore.getState().activeModal).toBeNull();
  });

  it("switches active tool", () => {
    useUIStore.getState().setActiveTool("pan");
    expect(useUIStore.getState().activeTool).toBe("pan");

    useUIStore.getState().setActiveTool("select");
    expect(useUIStore.getState().activeTool).toBe("select");
  });

  it("switches active panel", () => {
    useUIStore.getState().setActivePanel("splineEditor");
    expect(useUIStore.getState().activePanel).toBe("splineEditor");

    useUIStore.getState().setActivePanel("inspector");
    expect(useUIStore.getState().activePanel).toBe("inspector");
  });

  it("selects and deselects control points", () => {
    useUIStore.getState().setSelectedControlPoint(3);
    expect(useUIStore.getState().selectedControlPointIndex).toBe(3);

    useUIStore.getState().setSelectedControlPoint(null);
    expect(useUIStore.getState().selectedControlPointIndex).toBeNull();
  });

  it("UI state changes are independent of each other", () => {
    useUIStore.getState().openModal("templates");
    useUIStore.getState().setActiveTool("pan");
    useUIStore.getState().setSelectedControlPoint(1);

    const state = useUIStore.getState();
    expect(state.activeModal).toBe("templates");
    expect(state.activeTool).toBe("pan");
    expect(state.selectedControlPointIndex).toBe(1);
  });
});
