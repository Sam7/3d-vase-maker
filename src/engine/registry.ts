import type { TemplateDefinition } from "./types";

/**
 * Template Registry — Factory + Registry pattern.
 * Maps template IDs to their definitions.
 * UI reads the registry dynamically to populate the template modal
 * and inspector panel.
 */
class TemplateRegistryImpl {
  private templates = new Map<string, TemplateDefinition>();

  /**
   * Register a template definition. Throws if a template with the same ID
   * is already registered (prevents silent overwrites).
   */
  register(definition: TemplateDefinition): void {
    if (this.templates.has(definition.id)) {
      throw new Error(`Template "${definition.id}" is already registered.`);
    }
    this.templates.set(definition.id, definition);
  }

  /**
   * Get a template by ID. Throws if not found (fail-fast).
   */
  get(id: string): TemplateDefinition {
    const template = this.templates.get(id);
    if (!template) {
      throw new Error(`Template "${id}" not found in registry.`);
    }
    return template;
  }

  /**
   * List all registered templates.
   */
  list(): TemplateDefinition[] {
    return Array.from(this.templates.values());
  }

  /**
   * Check if a template is registered.
   */
  has(id: string): boolean {
    return this.templates.has(id);
  }

  /**
   * Clear all templates. Useful for testing.
   */
  clear(): void {
    this.templates.clear();
  }
}

/** Singleton registry instance */
export const templateRegistry = new TemplateRegistryImpl();
