import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ParamToggle } from "../inspector/param-toggle";

const OPTIONS = [
  { label: "None", value: "none" },
  { label: "Strip", value: "strip" },
  { label: "Voronoi", value: "voronoi" },
];

describe("ParamToggle", () => {
  it("renders label and all options", () => {
    render(
      <ParamToggle label="Effect" options={OPTIONS} value="none" onChange={() => {}} />,
    );
    expect(screen.getByText("Effect")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "None" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Strip" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Voronoi" })).toBeInTheDocument();
  });

  it("highlights active option", () => {
    render(
      <ParamToggle label="Effect" options={OPTIONS} value="strip" onChange={() => {}} />,
    );
    const strip = screen.getByRole("radio", { name: "Strip" });
    expect(strip).toHaveAttribute("data-state", "on");
  });

  it("calls onChange when option is clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ParamToggle label="Effect" options={OPTIONS} value="none" onChange={onChange} />,
    );

    await user.click(screen.getByRole("radio", { name: "Voronoi" }));
    expect(onChange).toHaveBeenCalledWith("voronoi");
  });
});
