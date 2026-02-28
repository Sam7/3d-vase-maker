import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ParamSlider } from "../inspector/param-slider";

describe("ParamSlider", () => {
  it("renders label and value input", () => {
    render(
      <ParamSlider
        label="Test Param"
        value={50}
        min={0}
        max={100}
        step={1}
        onChange={() => {}}
      />,
    );
    expect(screen.getByText("Test Param")).toBeInTheDocument();
    expect(screen.getByLabelText("Test Param value")).toHaveValue(50);
  });

  it("calls onChange when input value changes", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ParamSlider
        label="Test"
        value={50}
        min={0}
        max={100}
        step={1}
        onChange={onChange}
      />,
    );

    const input = screen.getByLabelText("Test value");
    await user.clear(input);
    await user.type(input, "75");

    expect(onChange).toHaveBeenCalled();
  });

  it("clamps input values to min/max range", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ParamSlider
        label="Test"
        value={50}
        min={10}
        max={90}
        step={1}
        onChange={onChange}
      />,
    );

    const input = screen.getByLabelText("Test value");
    await user.clear(input);
    await user.type(input, "200");

    // The last call should have clamped to max
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    expect(lastCall[0]).toBeLessThanOrEqual(90);
  });
});
