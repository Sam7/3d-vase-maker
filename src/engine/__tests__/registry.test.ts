import { describe, it, expect, beforeEach } from "vitest";
import { templateRegistry } from "../registry";
import type { TemplateDefinition } from "../types";

function createMockTemplate(id: string): TemplateDefinition {
  return {
    id,
    name: `Template ${id}`,
    description: `Mock template ${id}`,
    schema: { groups: [] },
    defaults: {},
    presets: [],
    stages: [],
    effects: [],
  };
}

describe("TemplateRegistry", () => {
  beforeEach(() => {
    templateRegistry.clear();
  });

  it("registers and retrieves a template", () => {
    const template = createMockTemplate("test-1");
    templateRegistry.register(template);
    expect(templateRegistry.get("test-1")).toBe(template);
  });

  it("throws on duplicate registration", () => {
    const template = createMockTemplate("dup");
    templateRegistry.register(template);
    expect(() => templateRegistry.register(template)).toThrow(
      'Template "dup" is already registered.',
    );
  });

  it("throws when getting non-existent template", () => {
    expect(() => templateRegistry.get("nope")).toThrow(
      'Template "nope" not found in registry.',
    );
  });

  it("lists all registered templates", () => {
    templateRegistry.register(createMockTemplate("a"));
    templateRegistry.register(createMockTemplate("b"));
    templateRegistry.register(createMockTemplate("c"));
    const list = templateRegistry.list();
    expect(list).toHaveLength(3);
    expect(list.map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("returns empty list when no templates registered", () => {
    expect(templateRegistry.list()).toEqual([]);
  });

  it("checks existence with has()", () => {
    templateRegistry.register(createMockTemplate("exists"));
    expect(templateRegistry.has("exists")).toBe(true);
    expect(templateRegistry.has("missing")).toBe(false);
  });

  it("clear() removes all templates", () => {
    templateRegistry.register(createMockTemplate("x"));
    templateRegistry.register(createMockTemplate("y"));
    templateRegistry.clear();
    expect(templateRegistry.list()).toEqual([]);
    expect(templateRegistry.has("x")).toBe(false);
  });
});
