import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InspectorPanel } from "../inspector/inspector-panel";
import { useModelStore } from "@/stores/model-store";
import { VASE_DEFAULTS } from "@/engine/templates/vase";

describe("InspectorPanel", () => {
  beforeEach(() => {
    useModelStore.setState({ params: { ...VASE_DEFAULTS } });
  });

  it("renders panel header", () => {
    render(<InspectorPanel />);
    expect(screen.getByText("Shape & Surface")).toBeInTheDocument();
  });

  it("renders all 5 section groups", () => {
    render(<InspectorPanel />);
    expect(screen.getByText("Cross Section Shape")).toBeInTheDocument();
    expect(screen.getByText("Body Shape")).toBeInTheDocument();
    expect(screen.getByText("Shape Transform")).toBeInTheDocument();
    expect(screen.getByText("Surface Effects")).toBeInTheDocument();
    expect(screen.getByText("Vase Mode")).toBeInTheDocument();
  });

  it("shows edge number slider when polygon mode is selected", async () => {
    // Default is "default" mode — no edge number
    render(<InspectorPanel />);
    expect(screen.queryByText("Edge Number")).not.toBeInTheDocument();

    // Switch to polygon mode
    useModelStore.getState().setParam("crossSectionMode", "polygon");

    // Re-render
    const { unmount } = render(<InspectorPanel />);
    expect(screen.getAllByText("Edge Number").length).toBeGreaterThan(0);
    unmount();
  });

  it("hides wave fields when not in wave mode", () => {
    render(<InspectorPanel />);
    expect(screen.queryByText("Quantity")).not.toBeInTheDocument();
    expect(screen.queryByText("Amplitude")).not.toBeInTheDocument();
  });
});
