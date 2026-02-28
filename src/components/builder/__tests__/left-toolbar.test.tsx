import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeftToolbar } from "../left-toolbar/left-toolbar";
import { useUIStore } from "@/stores/ui-store";

// Wrap in TooltipProvider since LeftToolbar uses Tooltip
import { TooltipProvider } from "@/components/ui/tooltip";

function renderWithTooltip(ui: React.ReactNode) {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
}

describe("LeftToolbar", () => {
  beforeEach(() => {
    useUIStore.setState({
      activeModal: null,
      activeTool: "select",
    });
  });

  it("renders Templates button", () => {
    renderWithTooltip(<LeftToolbar />);
    expect(screen.getByRole("button", { name: "Templates" })).toBeInTheDocument();
  });

  it("renders Select button", () => {
    renderWithTooltip(<LeftToolbar />);
    expect(screen.getByRole("button", { name: "Select" })).toBeInTheDocument();
  });

  it("renders Undo and Redo buttons", () => {
    renderWithTooltip(<LeftToolbar />);
    expect(screen.getByRole("button", { name: /undo/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /redo/i })).toBeInTheDocument();
  });

  it("opens template modal when Templates is clicked", async () => {
    const user = userEvent.setup();
    renderWithTooltip(<LeftToolbar />);

    await user.click(screen.getByRole("button", { name: "Templates" }));
    expect(useUIStore.getState().activeModal).toBe("templates");
  });

  it("sets active tool to select when Select is clicked", async () => {
    useUIStore.setState({ activeTool: "pan" });
    const user = userEvent.setup();
    renderWithTooltip(<LeftToolbar />);

    await user.click(screen.getByRole("button", { name: "Select" }));
    expect(useUIStore.getState().activeTool).toBe("select");
  });
});
