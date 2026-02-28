# 3D Print Builder — Agent Instructions

## Product
Web-based parametric vase builder. Users generate/edit 3D-printable vases via sliders, toggles, spline editor, and template presets. Vase-only MVP; architecture supports future templates (bowl, pen holder, urn).

## Tech Stack
| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, `src/` dir) |
| Language | TypeScript (strict mode) |
| 3D | three.js + React Three Fiber + @react-three/drei |
| UI | ShadCN/ui (Radix primitives) + Tailwind CSS v4 (dark theme) |
| State | Zustand + zundo (undo/redo) |
| 2D Editor | react-konva |
| Validation | Zod (param schemas) |
| Testing | Vitest + Testing Library + Playwright + Storybook 8 |
| Package Mgr | yarn |
| CI | GitHub Actions |

## Architecture — Three State Layers
1. **Authoring state** (`stores/model-store.ts`) — template ID + params. Undo/redo tracked via zundo. This is the source of truth.
2. **Derived geometry** (`stores/geometry-cache.ts`) — BufferGeometry regenerated from params. NEVER undo-tracked. Treat as cache.
3. **UI state** (`stores/ui-store.ts`) — panel visibility, active tool, modal state. NEVER undo-tracked.

## Critical Rules
- **Engine is pure TypeScript** — `src/engine/` has ZERO React imports. No hooks, no components, no JSX. This enables unit testing without DOM/WebGL.
- **Geometry is derived, not stored** — Undo/redo operates on params only. Geometry regenerates from param snapshots.
- **WebGL = Client Components** — All R3F/Canvas code must be `"use client"` and loaded via `next/dynamic` with `ssr: false`.
- **Schema-driven UI** — Inspector sections render from `ParamSchema` metadata. Adding a param = adding to schema, not editing JSX.
- **ShadCN for ALL UI primitives** — Dialog, Slider, Collapsible, ToggleGroup, Input, Button, Tooltip, Card, ScrollArea, Badge, Label, Separator. Only exceptions: R3F Canvas, Konva Stage, ViewCube.
- **Co-locate tests** — UI component tests live in `__tests__/` adjacent to components. Engine tests in `engine/__tests__/`.

## Directory Structure
```
src/
├── app/                     # Next.js App Router
│   ├── layout.tsx           # Root: fonts, TooltipProvider, ThemeProvider
│   └── builder/page.tsx     # Server shell → dynamic <BuilderShell />
├── components/
│   ├── ui/                  # ShadCN-generated (DO NOT manually edit)
│   └── builder/             # Builder-specific composed components
│       ├── builder-shell.tsx
│       ├── top-bar/
│       ├── left-toolbar/
│       ├── viewport/        # R3F Canvas, vase mesh, lighting, ground
│       ├── inspector/       # Schema-driven param panels
│       │   ├── sections/    # Per-section editors
│       │   └── param-slider.tsx, param-toggle.tsx, section-renderer.tsx
│       ├── spline-editor/   # react-konva spline editing
│       └── templates/       # Modal + cards
├── engine/                  # Pure TS — NO React
│   ├── types.ts
│   ├── registry.ts
│   ├── templates/vase/      # definition, params (Zod), presets
│   ├── generators/          # pipeline, base-surface, cross-section, transforms
│   │   └── effects/         # Strategy pattern: strip, voronoi, low-poly
│   ├── spline/              # catmull-rom, linear, evaluate
│   ├── validation/          # param-guards
│   └── workers/             # Web Worker for heavy generation
├── stores/                  # Zustand stores (model, ui, geometry-cache)
├── hooks/                   # use-param-control, use-geometry, use-multi-res
├── lib/                     # utils (cn), constants, dynamic-import helpers
└── types/                   # Shared TS types
```

## Design Patterns
- **Strategy** — `SurfaceEffect` interface: `{ name, apply(geometry, params) }`. Each effect is a strategy.
- **Factory + Registry** — `TemplateRegistry` maps IDs → `TemplateDefinition`. UI reads registry dynamically.
- **Pipeline Composition** — `baseSurface → crossSection → transform → effect → output`. Pure functions, composable.
- **Command/Memento** — zundo snapshots on meaningful boundaries (slider release, point drop, mode switch).
- **Facade** — `useGeometry()` hook is the single React↔Engine interface.

## Undo/Redo Boundaries
Capture snapshot on: slider `pointerup`, control point `dragend`, mode toggle click, template load.
Do NOT capture on: intermediate drag events, geometry regeneration, UI state changes.
`loadTemplate`/`loadPreset` clears undo history.

## Multi-Resolution Strategy
- **Editing** (during drag): low segments, fast
- **Preview** (on release): medium segments, ~50ms
- **Final** (after 500ms idle): high segments
- **Export** (deferred): highest, separate pipeline

## Testing Expectations
- Engine code: ≥95% unit test coverage. Pure function tests, snapshot tests for geometry, benchmarks.
- Stores: full CRUD + undo/redo traversal tests.
- UI components: Testing Library render + interaction tests. Storybook stories for visual dev.
- Integration: param change → geometry update → viewport render.
- E2E: Playwright full user journeys, keyboard nav, cross-browser (Chrome + Firefox).

## Performance Guidelines
- Use `BufferGeometry` everywhere. Avoid `Geometry`.
- Use indexed geometry (shared vertices via index buffer).
- Debounce generation during slider drag. Full-res on commit.
- Avoid buffer reallocation — typed arrays are fixed-size.
- Use `InstancedMesh` for repeated elements (strip patterns).
- Worker-based generation for expensive effects (high-density strip, voronoi).

## Naming Conventions
- Files: `kebab-case.ts` / `kebab-case.tsx`
- Components: `PascalCase`
- Hooks: `use-kebab-case.ts` exporting `useCamelCase`
- Store files: `kebab-case.ts` exporting `useCamelCaseStore`
- Engine functions: `camelCase`
- Types/Interfaces: `PascalCase`
- Constants: `UPPER_SNAKE_CASE`
