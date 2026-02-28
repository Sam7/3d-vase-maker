import { describe, it, expect, beforeEach } from "vitest";
import { useModelStore } from "../model-store";
import { VASE_DEFAULTS } from "@/engine/templates/vase/params";

describe("useModelStore", () => {
  beforeEach(() => {
    // Reset to initial state
    useModelStore.setState({
      templateId: "vase",
      params: { ...VASE_DEFAULTS },
      projectTitle: "Vase Draft",
    });
    useModelStore.temporal.getState().clear();
  });

  it("initializes with default state", () => {
    const state = useModelStore.getState();
    expect(state.templateId).toBe("vase");
    expect(state.params).toEqual(VASE_DEFAULTS);
    expect(state.projectTitle).toBe("Vase Draft");
  });

  it("setParam updates a single parameter", () => {
    useModelStore.getState().setParam("twistAngle", 45);
    expect(useModelStore.getState().params.twistAngle).toBe(45);
  });

  it("setParams updates multiple parameters", () => {
    useModelStore.getState().setParams({
      twistAngle: 90,
      crossSectionMode: "polygon",
      edgeNumber: 8,
    });
    const { params } = useModelStore.getState();
    expect(params.twistAngle).toBe(90);
    expect(params.crossSectionMode).toBe("polygon");
    expect(params.edgeNumber).toBe(8);
  });

  it("setParam does not affect unrelated params", () => {
    const before = { ...useModelStore.getState().params };
    useModelStore.getState().setParam("twistAngle", 180);
    const after = useModelStore.getState().params;
    expect(after.crossSectionMode).toBe(before.crossSectionMode);
    expect(after.edgeNumber).toBe(before.edgeNumber);
    expect(after.controlPoints).toEqual(before.controlPoints);
  });

  it("loadPreset resets params and sets templateId", () => {
    // First modify some params
    useModelStore.getState().setParam("twistAngle", 123);

    // Load a preset
    useModelStore.getState().loadPreset("pear-shaped", {
      crossSectionMode: "default",
      transformMode: "none",
    });

    const state = useModelStore.getState();
    expect(state.templateId).toBe("pear-shaped");
    // Should have parsed defaults for fields not in preset
    expect(state.params.crossSectionMode).toBe("default");
    expect(state.params.edgeNumber).toBe(6); // Default
  });

  it("loadPreset clears undo history", () => {
    // Make some changes to create undo history
    useModelStore.getState().setParam("twistAngle", 10);
    useModelStore.getState().setParam("twistAngle", 20);
    useModelStore.getState().setParam("twistAngle", 30);

    // Load preset (should clear history)
    useModelStore.getState().loadPreset("test", { twistAngle: 0 });

    // pastStates should be empty after clear
    const temporal = useModelStore.temporal.getState();
    expect(temporal.pastStates).toHaveLength(0);
  });

  it("resetParams returns to defaults", () => {
    useModelStore.getState().setParams({
      twistAngle: 500,
      crossSectionMode: "wave",
      effectType: "strip",
    });
    useModelStore.getState().resetParams();
    expect(useModelStore.getState().params).toEqual(VASE_DEFAULTS);
  });

  it("setProjectTitle updates title", () => {
    useModelStore.getState().setProjectTitle("My Custom Vase");
    expect(useModelStore.getState().projectTitle).toBe("My Custom Vase");
  });

  // ─── Undo/Redo Tests ─────────────────────────────────────────

  it("undo reverts the last param change", () => {
    const original = useModelStore.getState().params.twistAngle;
    useModelStore.getState().setParam("twistAngle", 45);
    expect(useModelStore.getState().params.twistAngle).toBe(45);

    useModelStore.temporal.getState().undo();
    expect(useModelStore.getState().params.twistAngle).toBe(original);
  });

  it("redo re-applies the undone change", () => {
    useModelStore.getState().setParam("twistAngle", 45);
    useModelStore.temporal.getState().undo();
    useModelStore.temporal.getState().redo();
    expect(useModelStore.getState().params.twistAngle).toBe(45);
  });

  it("multiple undo steps work correctly", () => {
    useModelStore.getState().setParam("twistAngle", 10);
    useModelStore.getState().setParam("twistAngle", 20);
    useModelStore.getState().setParam("twistAngle", 30);

    useModelStore.temporal.getState().undo();
    expect(useModelStore.getState().params.twistAngle).toBe(20);

    useModelStore.temporal.getState().undo();
    expect(useModelStore.getState().params.twistAngle).toBe(10);

    useModelStore.temporal.getState().undo();
    expect(useModelStore.getState().params.twistAngle).toBe(VASE_DEFAULTS.twistAngle);
  });

  it("undo does nothing when history is empty", () => {
    const before = useModelStore.getState().params;
    useModelStore.temporal.getState().undo();
    expect(useModelStore.getState().params).toEqual(before);
  });

  it("redo does nothing when there is nothing to redo", () => {
    useModelStore.getState().setParam("twistAngle", 45);
    const after = useModelStore.getState().params;
    useModelStore.temporal.getState().redo();
    expect(useModelStore.getState().params).toEqual(after);
  });
});
