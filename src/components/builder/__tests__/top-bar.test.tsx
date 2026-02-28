import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TopBar } from "../top-bar/top-bar";
import { useModelStore } from "@/stores/model-store";

// Wrap in TooltipProvider is NOT needed for TopBar alone

describe("TopBar", () => {
  beforeEach(() => {
    useModelStore.setState({
      projectTitle: "Vase Draft",
    });
  });

  it("renders project title", () => {
    render(<TopBar />);
    expect(screen.getByText("Vase Draft")).toBeInTheDocument();
  });

  it("renders Export button", () => {
    render(<TopBar />);
    expect(screen.getByRole("button", { name: /export/i })).toBeInTheDocument();
  });

  it("renders credit badge", () => {
    render(<TopBar />);
    expect(screen.getByText(/credit: 70/i)).toBeInTheDocument();
  });

  it("enters edit mode when title is clicked", async () => {
    const user = userEvent.setup();
    render(<TopBar />);

    await user.click(screen.getByLabelText("Edit project title"));

    const input = screen.getByLabelText("Project title");
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("Vase Draft");
  });

  it("saves title on Enter", async () => {
    const user = userEvent.setup();
    render(<TopBar />);

    await user.click(screen.getByLabelText("Edit project title"));
    const input = screen.getByLabelText("Project title");
    await user.clear(input);
    await user.type(input, "My Custom Vase");
    await user.keyboard("{Enter}");

    expect(useModelStore.getState().projectTitle).toBe("My Custom Vase");
  });

  it("cancels edit on Escape", async () => {
    const user = userEvent.setup();
    render(<TopBar />);

    await user.click(screen.getByLabelText("Edit project title"));
    const input = screen.getByLabelText("Project title");
    await user.clear(input);
    await user.type(input, "Cancelled");
    await user.keyboard("{Escape}");

    // Title should still be the original
    expect(screen.getByText("Vase Draft")).toBeInTheDocument();
    expect(useModelStore.getState().projectTitle).toBe("Vase Draft");
  });
});
