## Plan: Parametric Vase Builder — Full MVP

**TL;DR**: Build a Next.js 15 (App Router) parametric vase builder with React Three Fiber for 3D, ShadCN/ui for all UI primitives, Zustand+zundo for state/undo-redo, and react-konva for the spline editor. The architecture is structured around a **pure geometry engine** (zero React dependencies, trivially testable), a **data-driven template registry** (Strategy + Factory patterns) that drives dynamic UI, and **three isolated state layers** (authoring params → derived geometry cache → UI state). Every phase ships with its own test gate — unit, component, integration, or E2E — so nothing progresses untested. ShadCN dark theme is applied globally with Tailwind v4 CSS variables. Storybook is introduced in Phase 1 for isolated component dev. GitHub Actions CI enforces lint/type-check/test on every PR from day one.

---

### Architecture Overview

```
src/
├── app/                             # Next.js App Router (mostly Server Components)
│   ├── layout.tsx                   # Root: fonts, TooltipProvider, ThemeProvider
│   ├── page.tsx                     # Redirect → /builder
│   └── builder/
│       └── page.tsx                 # Server shell → <BuilderClient />
│
├── components/
│   ├── ui/                          # ShadCN-generated (Dialog, Slider, Collapsible, etc.)
│   ├── builder/                     # Builder-specific composed components
│   │   ├── builder-shell.tsx        # Client boundary: assembles 3 panels + top bar
│   │   ├── top-bar/
│   │   │   ├── top-bar.tsx
│   │   │   ├── project-title.tsx
│   │   │   └── credit-badge.tsx
│   │   ├── left-toolbar/
│   │   │   ├── left-toolbar.tsx
│   │   │   ├── toolbar-button.tsx
│   │   │   └── view-cube.tsx        # R3F sub-canvas for orientation gizmo
│   │   ├── viewport/
│   │   │   ├── viewport-canvas.tsx  # R3F <Canvas> + OrbitControls
│   │   │   ├── vase-mesh.tsx        # Consumes geometry from hook
│   │   │   ├── scene-lighting.tsx
│   │   │   └── ground-plane.tsx
│   │   ├── inspector/
│   │   │   ├── inspector-panel.tsx  # Scroll container with dynamic sections
│   │   │   ├── param-slider.tsx     # ShadCN Slider + Input compound control
│   │   │   ├── param-toggle.tsx     # ShadCN ToggleGroup wrapper
│   │   │   ├── section-renderer.tsx # Renders sections from param schema
│   │   │   ├── sections/           # One file per section (co-located)
│   │   │   │   ├── cross-section-editor.tsx
│   │   │   │   ├── body-shape-editor.tsx
│   │   │   │   ├── transform-editor.tsx
│   │   │   │   ├── surface-effects-editor.tsx
│   │   │   │   └── vase-mode-editor.tsx
│   │   │   └── __tests__/          # Co-located component tests
│   │   ├── spline-editor/
│   │   │   ├── spline-panel.tsx     # Replaces inspector when "Draw It >"
│   │   │   ├── spline-canvas.tsx    # react-konva Stage + Layer
│   │   │   ├── control-point.tsx    # Draggable Konva Circle
│   │   │   ├── spline-curve.tsx     # Konva Line rendering the curve
│   │   │   ├── spline-toolbar.tsx   # Tools: add/remove/pen/hand/zoom/grid
│   │   │   ├── point-position.tsx   # X/Y mm inputs (ShadCN Input)
│   │   │   └── __tests__/
│   │   └── templates/
│   │       ├── template-modal.tsx   # ShadCN Dialog with grid
│   │       ├── template-card.tsx    # ShadCN Card
│   │       └── __tests__/
│
├── engine/                          # Pure TypeScript — ZERO React imports
│   ├── types.ts                     # TemplateDefinition, ParamSchema, GeneratorPipeline
│   ├── registry.ts                  # Template registry (Map<string, TemplateDefinition>)
│   ├── templates/
│   │   └── vase/
│   │       ├── definition.ts        # VaseTemplateDefinition
│   │       ├── params.ts            # Zod schema + defaults + UI metadata
│   │       └── presets.ts           # 7 curated presets (from mockups)
│   ├── generators/
│   │   ├── pipeline.ts             # Composable generator pipeline runner
│   │   ├── base-surface.ts         # Profile revolution (lathe-like)
│   │   ├── cross-section.ts        # θ-varying radius functions (polygon, wave, etc.)
│   │   ├── transforms.ts           # Twist, spiral transforms
│   │   └── effects/
│   │       ├── types.ts            # SurfaceEffect interface (Strategy pattern)
│   │       ├── strip.ts
│   │       ├── voronoi.ts
│   │       └── low-poly.ts
│   ├── spline/
│   │   ├── catmull-rom.ts          # Catmull-Rom interpolation
│   │   ├── linear.ts               # Polyline mode
│   │   └── evaluate.ts             # Unified evaluator
│   ├── validation/
│   │   └── param-guards.ts         # Runtime validation, self-intersection heuristics
│   ├── workers/
│   │   └── geometry.worker.ts      # Offload expensive generation
│   └── __tests__/                   # Co-located engine unit tests
│       ├── cross-section.test.ts
│       ├── base-surface.test.ts
│       ├── transforms.test.ts
│       ├── spline.test.ts
│       ├── pipeline.test.ts
│       └── param-guards.test.ts
│
├── stores/
│   ├── model-store.ts              # Zustand: template params (zundo for undo/redo)
│   ├── ui-store.ts                 # Zustand: panel state, modal, active tool
│   ├── geometry-cache.ts           # Zustand: derived BufferGeometry (NOT undo-tracked)
│   └── __tests__/
│       ├── model-store.test.ts
│       └── ui-store.test.ts
│
├── hooks/
│   ├── use-param-control.ts        # Binds slider+input to store param with debounce
│   ├── use-geometry.ts             # Subscribes to model-store, triggers generation
│   ├── use-multi-res.ts            # Low-res during drag, high-res on commit
│   └── use-keyboard-shortcuts.ts   # Ctrl+Z, Ctrl+Shift+Z, etc.
│
├── lib/
│   ├── utils.ts                    # ShadCN cn() helper
│   ├── constants.ts                # Default params, segment counts, etc.
│   └── dynamic-import.ts           # next/dynamic wrappers for WebGL components
│
└── types/
    └── index.ts                     # Shared TS types (re-exported from engine/types)
```

**Self-critique on structure**: I considered co-locating engine tests inside each generator file's directory, but chose a single `engine/__tests__/` folder because the engine is designed to be tested as a cohesive unit — generators compose via the pipeline, and tests frequently assert cross-cutting behavior. Inspector section files ARE co-located with their `__tests__/` because they're independently testable UI components. This is an intentional asymmetry.

---

### ShadCN Component Map

Every UI primitive comes from ShadCN (which wraps Radix). Here's the mapping:

| UI Element | ShadCN Component | Usage |
|---|---|---|
| Template modal | `Dialog` + `DialogContent` | "Start with Templates" overlay |
| Template cards | `Card` + `CardHeader` + `CardContent` | Grid items in modal |
| Inspector sections | `Collapsible` + `CollapsibleTrigger` + `CollapsibleContent` | Expandable param groups |
| Mode selectors | `ToggleGroup` + `ToggleGroupItem` | Cross-section mode, effect mode, wave option, strip style, vase mode |
| All sliders | `Slider` | Edge number, quantity, amplitude, twist angle, width, height, density |
| Numeric inputs | `Input` (type="number") | Paired with every slider |
| All buttons | `Button` | Export, Templates, toolbar icons, spline tools |
| Toolbar tooltips | `Tooltip` + `TooltipTrigger` + `TooltipContent` | Left toolbar icon labels |
| Right panel scroll | `ScrollArea` | Inspector panel overflow |
| Section dividers | `Separator` | Between inspector groups |
| Control labels | `Label` | All param labels |
| Credit display | `Badge` | "Credit: 70" in top bar |
| Project title edit | `Input` (inline edit) | Editable title in top bar |
| Point position | `Input` (type="number") | X/Y mm fields in spline editor |

**Where ShadCN does NOT apply** (custom components needed):
- **ViewCube**: A tiny R3F `<Canvas>` rendering a 3D orientation cube. No ShadCN equivalent.
- **Spline canvas**: react-konva `<Stage>/<Layer>`. This is a 2D canvas, not DOM.
- **3D Viewport**: R3F `<Canvas>`. Pure WebGL.

**Self-critique**: The brief suggested Radix primitives directly; ShadCN is strictly better here because it gives us the same Radix accessibility with pre-styled dark-theme components, reducing custom CSS by ~60%. The only risk is ShadCN's Tailwind v4 support — it's stable as of 2025, but if any edge cases arise, we can eject to raw Radix since ShadCN gives us the source.

---

### Key Design Patterns

1. **Strategy Pattern** — Surface effects implement a `SurfaceEffect` interface: `{ apply(geometry, params): BufferGeometry }`. Adding a new effect = adding a new strategy, zero changes to pipeline.

2. **Factory + Registry** — `TemplateRegistry` maps template IDs to `TemplateDefinition` objects. The UI reads the registry to populate the modal and dynamically render inspector sections. No hardcoded switch statements.

3. **Schema-Driven UI** — Each `TemplateDefinition` includes a `ParamSchema` (Zod schema + UI metadata: group, label, min, max, step, control type). The `SectionRenderer` iterates over `schema.groups` and emits the correct ShadCN controls. Adding a param = adding it to the schema.

4. **Command / Memento** (via zundo) — Model store snapshots are captured on meaningful boundaries (slider release, control point drop, mode switch). Undo/redo traverses snapshots. Geometry is *never* stored in history — it's re-derived from params.

5. **Pipeline Composition** — Generation runs as: `baseSurface → crossSection → transform → effect → output`. Each stage is a pure function `(geometry, params) → geometry`. Stages can be skipped, composed, or replaced per template.

6. **Facade** — `useGeometry()` hook is the single interface between React and the engine. Components never import engine modules directly; the hook handles debouncing, multi-resolution switching, and worker delegation.

---

### Phased Implementation with Progressive Testing

#### Phase 0: Project Scaffolding & CI Foundation
**Goal**: Bootable Next.js 15 project with tooling, CI, and the first green test.

**Steps**:
1. `yarn create next-app` with App Router, TypeScript strict mode, Tailwind v4, `src/` directory.
2. Install ShadCN CLI, initialize with dark theme CSS variables. Add first components: `Button`, `Dialog`, `Slider`, `Input`, `Collapsible`, `ToggleGroup`, `Tooltip`, `Card`, `ScrollArea`, `Separator`, `Label`, `Badge`.
3. Configure Vitest with `@testing-library/react`, `jsdom`, path aliases matching `tsconfig.json`.
4. Configure Playwright (install browsers, `playwright.config.ts`).
5. Initialize Storybook 8 with Next.js framework adapter.
6. Add ESLint (strict + React + import order), Prettier, `lint-staged` + Husky pre-commit hooks.
7. Create GitHub Actions workflow: `lint → type-check → vitest → build → playwright`.
8. Add `next.config.ts` with `transpilePackages: ['three']`.
9. First test: `app/page.test.tsx` — a trivial render test that the page mounts.
10. First Storybook story: `Button.stories.tsx` confirming ShadCN dark theme renders.

**Test gate**: CI passes. `yarn lint && yarn type-check && yarn test && yarn build` all green.

---

#### Phase 1: Engine Foundation — Types, Spline Math, Param Schema
**Goal**: Pure TypeScript engine with 100% unit test coverage. No React yet.

**Steps**:
1. Define core types in `engine/types.ts`: `ParamSchema`, `ParamGroup`, `ParamField`, `TemplateDefinition`, `GeneratorStage`, `SurfaceEffect`.
2. Implement spline math in `engine/spline/`: Catmull-Rom interpolation (curve mode) and linear interpolation (polyline mode). These are pure functions: `(controlPoints: Vec2[], t: number) → Vec2`.
3. Implement `engine/spline/evaluate.ts`: unified evaluator that samples N points along the spline for a given mode.
4. Define vase param schema in `engine/templates/vase/params.ts` using Zod: typed defaults, min/max/step, UI group assignments. Include all param groups from the brief: cross-section, body shape, transform, effects, vase mode.
5. Implement `engine/validation/param-guards.ts`: functions that check for negative radii, extreme polygon counts, max twist angles, self-intersection heuristics.
6. Implement `engine/registry.ts`: a `Map<string, TemplateDefinition>` with `register()`, `get()`, `list()`.

**Tests** (all pure unit tests, fast):
- `spline.test.ts`: Catmull-Rom produces smooth curves through control points; linear mode produces straight segments; edge cases (1 point, 2 points, duplicate points).
- `param-guards.test.ts`: validates min/max clamping, rejects negative radii, detects runaway polygon counts.
- `registry.test.ts`: register/get/list templates; duplicate ID throws; empty registry returns empty list.
- Zod param schema tests: default values parse correctly; out-of-range values are caught.

**Test gate**: `yarn test --run engine/` — all green, coverage ≥95% on engine modules.

**Self-critique**: I debated whether to use Zod or a simpler schema format. Zod adds a dependency but gives us runtime validation, TypeScript inference, and `.parse()` for template preset loading — all of which we need. The alternative (manual validation) would be more code and more error-prone.

---

#### Phase 2: State Management & Undo/Redo
**Goal**: Zustand stores with zundo history, fully tested in isolation.

**Steps**:
1. Implement `stores/model-store.ts`: Zustand store holding current template ID + params object. Actions: `setParam(path, value)`, `setParams(partial)`, `loadTemplate(id)`, `loadPreset(presetId)`. Middleware: `temporal` from zundo for undo/redo.
2. Implement `stores/ui-store.ts`: Zustand store for `activePanel`, `modalOpen`, `activeTool`, `splineEditorOpen`, `selectedControlPointIndex`.
3. Implement `stores/geometry-cache.ts`: Zustand store holding `currentGeometry: BufferGeometry | null`, `resolution: 'editing' | 'preview' | 'final'`, `isGenerating: boolean`. No history tracking.
4. Define clear **command boundaries** for undo/redo: snapshots are captured on `mouseup`/`pointerup` for sliders, on control point drop for spline editor, on mode toggle click. NOT on every intermediate drag event.

**Tests**:
- `model-store.test.ts`: `setParam` updates correctly; `loadTemplate` resets all params to defaults; undo reverts last `setParam`; redo re-applies; multiple undo steps work; undo stack limit works; `loadTemplate` clears undo history.
- `ui-store.test.ts`: toggle modal; switch active tool; open/close spline editor; stores are independent (changing UI state does not affect model store).

**Test gate**: All store tests pass. Undo/redo traversal handles ≥20 steps correctly.

---

#### Phase 3: Layout Shell & Navigation
**Goal**: The four-region layout (top bar, left toolbar, center viewport placeholder, right panel placeholder) renders correctly and is responsive.

**Steps**:
1. Build `app/builder/page.tsx` as a Server Component that renders `<BuilderShell />` via `next/dynamic` with `ssr: false`.
2. Build `builder-shell.tsx` ("use client"): CSS Grid layout with `grid-template-areas` for top/left/center/right. Use Tailwind v4.
3. Build `top-bar.tsx`: ShadCN `Button` for Export, `Badge` for credit, inline-editable `Input` for project title (with pencil icon toggle).
4. Build `left-toolbar.tsx`: vertical flex of ShadCN `Button` (icon variants) wrapped in `Tooltip`. Icons from `lucide-react`: `Box` (templates), `MousePointer` (select), `Undo2`, `Redo2`, `ZoomIn`, `ZoomOut`.
5. Build placeholder `viewport-canvas.tsx`: a colored div with "3D Viewport" text (R3F added in Phase 5).
6. Build placeholder `inspector-panel.tsx`: ShadCN `ScrollArea` with section headings.
7. Wire toolbar buttons to `ui-store` actions: template modal toggle, undo/redo dispatch.

**Tests**:
- Component tests (Vitest + Testing Library): `top-bar.test.tsx` — renders title, can toggle edit mode, export button present. `left-toolbar.test.tsx` — all toolbar buttons render, click dispatches correct store actions.
- Storybook stories: `TopBar.stories.tsx`, `LeftToolbar.stories.tsx`, `BuilderShell.stories.tsx`.
- Responsive check: Storybook viewports at 1280px, 1920px, tablet.

**Test gate**: All component tests pass. Storybook renders without errors. Layout matches mockup structure.

---

#### Phase 4: Inspector Panel — Schema-Driven Parameter Controls
**Goal**: The right panel dynamically renders all parameter sections from the vase param schema, wired to the model store.

**Steps**:
1. Build `param-slider.tsx`: compound control combining ShadCN `Label` + `Slider` + `Input[type=number]`. Props: `label`, `value`, `min`, `max`, `step`, `onChange`, `onCommit` (for undo boundary). The slider and input are bidirectionally synced.
2. Build `param-toggle.tsx`: ShadCN `ToggleGroup` wrapper. Props: `options`, `value`, `onChange`.
3. Build `section-renderer.tsx`: reads a `ParamGroup` from the schema and emits the correct controls. Switch on `field.type`: `'slider'` → `<ParamSlider>`, `'toggle'` → `<ParamToggle>`, `'action'` → `<Button>` (for "Draw It >").
4. Build each section component in `inspector/sections/`: `CrossSectionEditor`, `BodyShapeEditor`, `TransformEditor`, `SurfaceEffectsEditor`, `VaseModeEditor`. Each wraps its content in ShadCN `Collapsible`.
5. Conditional rendering: when a mode changes (e.g., Cross Section → Wave), the sub-params for Wave appear. When Cross Section → Polygon, Edge Number appears. This is driven by the param schema's `visibleWhen` conditions.
6. Build `inspector-panel.tsx`: maps over the vase definition's groups, renders each `Collapsible` section. Uses `ScrollArea` for overflow.

**Tests**:
- `param-slider.test.tsx`: renders label/slider/input; changing slider updates input; changing input updates slider; `onCommit` fires on mouseup, not during drag; respects min/max.
- `param-toggle.test.tsx`: renders options; clicking dispatches onChange with correct value.
- `section-renderer.test.tsx`: given a ParamGroup, renders the correct number and type of controls.
- `cross-section-editor.test.tsx`: mode toggle shows/hides correct sub-params (Polygon → Edge Number; Wave → Quantity + Amplitude + Wave Option).
- Storybook: stories for every section in every mode state.

**Test gate**: Full inspector panel renders, all controls wired, conditional visibility works. Zero ShadCN accessibility warnings.

**Self-critique**: I debated fully dynamic rendering (100% schema-driven) vs. hand-coded section components. Pure dynamic rendering is cleaner architecturally but makes the UI harder to customize per-section. The **hybrid** approach — schema drives *which* controls appear, but each section component can add custom layout/grouping — gives us both flexibility and maintainability. A future "pen holder" template can reuse `SectionRenderer` but provide its own section components if needed.

---

#### Phase 5: 3D Viewport — R3F Canvas, Camera, Lighting
**Goal**: A working 3D viewport with orbit/pan/zoom, view cube, ground plane, and a placeholder geometry (spinning box or torus).

**Steps**:
1. Replace viewport placeholder with real R3F `<Canvas>` in `viewport-canvas.tsx`. Use `next/dynamic` with `ssr: false` to avoid SSR issues.
2. Add `OrbitControls` from `@react-three/drei` with standard mapping: left-drag=orbit, scroll=zoom, right-drag=pan.
3. Build `scene-lighting.tsx`: ambient light + directional light with soft shadows.
4. Build `ground-plane.tsx`: a large plane with shadow-receiving material.
5. Build `view-cube.tsx`: secondary R3F `<Canvas>` (small overlay, top-left or bottom-left of left toolbar), rendering a cube with face labels (Top/Bottom/Left/Right/Front/Back). Clicking a face animates the main camera to that orientation. Uses `@react-three/drei` `GizmoHelper` + `GizmoViewcube` or a custom implementation.
6. Add camera sync between view cube and main viewport (shared camera state or event bridge).
7. Render a placeholder `<mesh>` (e.g., `<torusKnotGeometry>`) to prove the pipeline works.

**Tests**:
- Integration test: `viewport-canvas.test.tsx` — canvas mounts without errors (using `@react-three/test-renderer` or a lightweight mock).
- Manual Storybook story: viewport with controls, can orbit the placeholder geometry.
- Playwright E2E (first one): navigate to `/builder`, confirm canvas element exists in DOM, no console errors.

**Test gate**: Viewport renders, camera controls work, view cube syncs. No WebGL context errors.

**Self-critique**: Testing R3F is genuinely difficult. `@react-three/test-renderer` exists but is limited. My strategy: (a) keep R3F components thin — they receive geometry/params as props, do minimal logic; (b) test the *logic* that feeds them (hooks, stores, engine) thoroughly; (c) use Playwright for visual/integration confidence. This is a pragmatic trade-off, not a testing gap.

---

#### Phase 6: Geometry Engine — Base Surface + Cross Sections
**Goal**: The engine can generate real vase geometry from params. This is the heart of the system.

**Steps**:
1. Implement `engine/generators/base-surface.ts`: takes a profile curve (array of `{radius, height}` points) and revolves it around the Y axis with configurable radial segments. Output: vertices + indices + normals as typed arrays. This is a "custom LatheGeometry" that we control.
2. Implement `engine/generators/cross-section.ts`: functions that modify radius as a function of angle θ:
   - `polygon(θ, edgeCount)`: maps smooth radius to polygonal cross-section.
   - `wave(θ, quantity, amplitude, smooth)`: sinusoidal modulation.
   - `freeShape(θ, customProfile)`: user-drawn cross-section (future).
3. Implement `engine/generators/pipeline.ts`: the `generateMesh(templateDef, params, resolution)` function that chains stages: profile evaluation → cross-section application → output. Resolution param controls segment counts.
4. Wire up `hooks/use-geometry.ts`: subscribes to `model-store`, calls `pipeline.generateMesh()`, writes result to `geometry-cache`. Debounces during drag, full-res on commit.
5. Wire up `vase-mesh.tsx`: reads from `geometry-cache`, creates `<mesh>` with a `<bufferGeometry>` populated from the cache.

**Tests** (critical — this is complex math):
- `base-surface.test.ts`: generates correct vertex count for given segments; vertices form a closed ring at each height; normals point outward; output is valid (no NaN, no degenerate triangles).
- `cross-section.test.ts`: `polygon(θ, 4)` produces a square cross-section; `polygon(θ, 100)` approximates a circle; `wave` amplitude=0 equals default; wave quantity produces expected number of peaks.
- `pipeline.test.ts`: full pipeline with default params produces geometry with expected vertex/face count; changing one param produces different geometry; resolution 'editing' produces fewer vertices than 'final'.
- **Snapshot tests**: for a given param set, the output vertex array matches a stored snapshot (catches accidental regressions in geometry generation).
- **Benchmark test**: geometry generation for default vase at 'preview' resolution completes in <50ms (Vitest `bench`).

**Test gate**: All engine tests pass. Geometry renders correctly in viewport (visual confirmation in Storybook/Playwright).

---

#### Phase 7: Live Parameter → Geometry Pipeline
**Goal**: Changing any parameter in the inspector immediately updates the 3D preview smoothly.

**Steps**:
1. Implement `hooks/use-multi-res.ts`: during slider drag, generate at 'editing' resolution (fast); on slider release (`onCommit`), generate at 'preview' resolution; after 500ms idle, generate at 'final' resolution.
2. Wire `param-slider.tsx` to fire `onCommit` on `pointerup`, not just `onChange`. The model store captures undo snapshots on commit.
3. Implement frame-rate-aware throttling: if generation takes >16ms, skip intermediate frames during rapid slider dragging.
4. Ensure `vase-mesh.tsx` smoothly swaps geometry (no flicker): keep the old geometry visible until the new one is ready.
5. Test undo/redo end-to-end: change a slider → undo → geometry reverts → redo → geometry re-applies.

**Tests**:
- Integration test: change `twist.angle` in the store → `geometry-cache` updates → rendered mesh has different vertices.
- Integration test: rapid param changes (simulated) → no crashes, no memory leaks (check BufferGeometry disposal).
- Undo/redo integration test: 5 param changes → undo 3 → geometry matches state at step 2.
- Performance test: 100 rapid param updates in sequence → no frame drops (measured via `performance.now()`).

**Test gate**: Parameters and 3D preview are fully in sync. Undo/redo works for all param types.

---

#### Phase 8: Spline Editor (Body Shape → "Draw It >")
**Goal**: Full 2D spline editor with control points, curve/polyline modes, grid, and live 3D preview updates.

**Steps**:
1. Build `spline-panel.tsx`: replaces the inspector panel when "Draw It >" is clicked. Has back navigation button, "Shape Style" toggle (curve/corner using ShadCN `ToggleGroup`), and the canvas.
2. Build `spline-canvas.tsx`: react-konva `<Stage>` + `<Layer>`. Renders a grid background, the spline curve, and control points. Supports pan (hand tool) and zoom (scroll/pinch).
3. Build `control-point.tsx`: Konva `<Circle>` with `draggable={true}`. On drag, updates the control point position in `model-store`. On `dragend`, captures undo snapshot.
4. Build `spline-curve.tsx`: Konva `<Line>` that renders the evaluated spline path. Re-evaluates when control points change.
5. Build `spline-toolbar.tsx`: ShadCN `Button` icons for add point, remove point, reset, pen tool, hand tool, zoom in/out, grid toggle.
6. Build `point-position.tsx`: two ShadCN `Input[type=number]` fields for X (mm) and Y (mm) of the selected control point. Editing these updates the point position in the store.
7. Wire spline changes to the geometry pipeline: when control points change, the body profile is re-evaluated, and the 3D mesh regenerates.

**Tests**:
- `spline-canvas.test.tsx`: renders correct number of control points from store; adding a point increases count; removing decreases.
- `point-position.test.tsx`: displays selected point coordinates; editing X updates store; editing Y updates store.
- `spline-toolbar.test.tsx`: add/remove/reset buttons dispatch correct actions.
- Integration test: move a control point → spline re-evaluates → body profile changes → 3D mesh updates.
- Undo/redo test: move a point → undo → point returns to original position → 3D mesh matches.
- Storybook: `SplinePanel.stories.tsx` with various control point configurations.

**Test gate**: Full spline editing flow works. Curve and polyline modes produce visually distinct results. Undo/redo participates correctly.

---

#### Phase 9: Template System — Modal, Presets, Template Loading
**Goal**: "Start with Templates" modal works, selecting a template loads its preset params.

**Steps**:
1. Define 7 vase presets in `engine/templates/vase/presets.ts`: each is a named `Partial<VaseParams>` matching the mockup templates (Pear-Shaped, Vertical Spiral Bowl, etc.). Each preset specifies different body profiles, cross-sections, and effects.
2. Build `template-modal.tsx`: ShadCN `Dialog` containing a responsive CSS Grid of `template-card.tsx` components.
3. Build `template-card.tsx`: ShadCN `Card` with a thumbnail (initially a programmatic preview or static placeholder image) and title. On click, dispatches `model-store.loadPreset(presetId)`.
4. `loadPreset` action: resets params to defaults, then applies the preset partial, clears undo history, closes modal.
5. Wire the "Templates" button in `left-toolbar.tsx` to `ui-store.openModal('templates')`.

**Tests**:
- `template-modal.test.tsx`: opens/closes; renders correct number of cards; clicking a card fires `loadPreset`.
- `template-card.test.tsx`: renders title; click fires callback.
- Integration test: open modal → select "Pear-Shaped Vase" → params update → geometry regenerates → modal closes.
- Store test: `loadPreset` clears undo history (cannot undo past a template load).

**Test gate**: All 7 presets load correctly and produce valid geometry. Modal is keyboard-accessible (Tab, Enter, Escape).

---

#### Phase 10: Surface Effects & Shape Transform
**Goal**: Twist transform and all 3 surface effects (Strip, Voronoi, Low Poly) work as visual previews.

**Steps**:
1. Implement `engine/generators/transforms.ts`: `applyTwist(vertices, angle, height)` — rotates each vertex ring progressively around Y based on its height.
2. Implement `engine/generators/effects/strip.ts`: generates repeating ridge/groove patterns. Parameters: style (single/double), spiral angle, width, height, density. Uses vertex displacement along surface normals.
3. Implement `engine/generators/effects/low-poly.ts`: reduces tessellation and computes flat-shaded normals (split vertices so each face has its own normals).
4. Implement `engine/generators/effects/voronoi.ts`: generates 2D Voronoi cells (via `d3-delaunay`), maps them onto the vase surface UV space, creates displacement or cutout patterns. For MVP, this is **displacement-only** (visual preview, not solid cutouts).
5. Each effect implements the `SurfaceEffect` interface: `{ name, apply(geometry, params): geometry }`.
6. Wire `pipeline.ts` to chain effects after transforms.
7. Wire inspector sections: `TransformEditor` shows twist angle when Twist selected; `SurfaceEffectsEditor` shows per-effect params when selected.

**Tests**:
- `transforms.test.ts`: twist angle=0 produces no change; twist angle=360 produces one full rotation; vertices remain at correct heights after twist.
- `strip.test.ts`: density=0 produces no displacement; increasing density increases vertex displacement frequency; output normals are valid.
- `low-poly.test.ts`: output has flat normals (all normals within a face are identical); vertex count is ≤ input vertex count.
- `voronoi.test.ts`: generates expected number of cells for given seed count; mapping onto cylinder produces valid UVs.
- **Param guard tests**: extreme density values are clamped; max polygon budget is enforced.
- Performance benchmark: Strip at max density generates in <200ms.

**Test gate**: All effects produce valid geometry. No self-intersecting artifacts with default presets. Performance within bounds.

**Self-critique**: Voronoi on curved surfaces is the single highest-risk feature. My MVP approach — displacement-only, not true solid cutouts — is an honest trade-off. True Voronoi cutouts require a solid boolean backend (Manifold WASM), which I'm deliberately deferring. The architecture supports upgrading later because effects implement a clean `SurfaceEffect` interface — we can swap the displacement-based Voronoi for a boolean-based one without touching the pipeline or UI.

---

#### Phase 11: Keyboard Shortcuts & Polish
**Goal**: Keyboard shortcuts, final UI polish, responsive behavior, accessibility.

**Steps**:
1. Implement `hooks/use-keyboard-shortcuts.ts`: `Ctrl+Z` → undo, `Ctrl+Shift+Z` → redo, `Escape` → close modal/exit spline editor, `Delete` → remove selected control point.
2. Ensure all ShadCN components meet WCAG 2.1 AA: focus rings, ARIA labels, keyboard navigation in modal, slider keyboard control.
3. Add loading states: skeleton UI while geometry generates, spinner for heavy operations.
4. Add error boundaries around R3F canvas and spline editor (graceful fallback on WebGL failure).
5. Responsive layout: right panel collapses to bottom sheet on narrow viewports; left toolbar stays fixed.
6. Dark theme finalization: ensure all ShadCN CSS variables match the mockup's dark palette.

**Tests**:
- Keyboard shortcut tests: `Ctrl+Z` dispatches undo action; `Escape` closes modal.
- Accessibility audit: run `axe-core` via Playwright on the builder page — zero critical violations.
- Error boundary test: simulate WebGL context loss → fallback UI renders.

**Test gate**: All shortcuts work cross-platform (Ctrl on Windows, Cmd on Mac). Zero accessibility violations.

---

#### Phase 12: End-to-End & Performance Validation
**Goal**: Full Playwright E2E suite validating the complete user journey. Performance benchmarks.

**Steps**:
1. E2E test: launch builder → verify layout renders → open template modal → select a template → verify 3D viewport updates → modify slider → verify geometry changes → undo → verify revert → open spline editor → move a point → verify 3D updates → close editor.
2. E2E test: keyboard navigation only (Tab through controls, Enter to select, Escape to close).
3. Performance test: measure FPS during rapid slider manipulation (should stay >30fps).
4. Performance test: measure geometry generation time for all 7 presets at all resolutions.
5. Memory leak test: open/close template modal 50 times, load templates repeatedly — no memory growth.
6. Cross-browser E2E: Chrome + Firefox (Playwright).

**Test gate**: All E2E tests pass across browsers. Performance benchmarks meet targets.

---

### Verification Summary

| Phase | Test Type | Key Assertions |
|-------|-----------|---------------|
| 0 | CI smoke | Lint, type-check, build all pass |
| 1 | Unit (pure functions) | Spline math, param validation, registry |
| 2 | Unit (stores) | Zustand CRUD, undo/redo traversal |
| 3 | Component (RTL) | Layout renders, buttons dispatch actions |
| 4 | Component (RTL) | Schema→controls mapping, conditional visibility |
| 5 | Integration + E2E | Canvas mounts, camera controls work |
| 6 | Unit + snapshot + bench | Geometry correctness, vertex counts, perf |
| 7 | Integration | Param→geometry pipeline, multi-res, undo |
| 8 | Component + integration | Spline CRUD, live preview sync |
| 9 | Component + integration | Modal UX, preset loading |
| 10 | Unit + bench | Effect correctness, param guards, perf bounds |
| 11 | A11y + keyboard | Shortcuts, WCAG audit, error boundaries |
| 12 | E2E + perf | Full user journey, FPS, memory, cross-browser |

---

### Decisions

- **ShadCN over raw Radix**: ShadCN gives us the same Radix primitives with pre-built dark-theme styling and Tailwind v4 integration. We get the accessibility guarantees of Radix with ~60% less custom CSS. The brief's Radix recommendation is effectively superseded.
- **Zod for param schemas**: Adds a dependency but gives us runtime validation + TypeScript inference + `.parse()` for preset loading. Worth it for a data-driven UI.
- **Displacement Voronoi for MVP**: True Voronoi cutouts require manifold boolean operations. Displacement-only is visually convincing and architecturally upgradeable. The `SurfaceEffect` interface supports swapping implementations later.
- **react-konva for spline editor**: Brief suggested it, user confirmed. SVG alternative would be simpler to test but harder to implement pan/zoom/grid. Konva's React bindings match our stack.
- **Co-located tests for UI, centralized tests for engine**: UI components have diverse testing needs per component. Engine tests are cross-cutting and frequently test pipeline composition. Different concerns → different test organization.
- **No Web Workers in initial phases**: Workers are architecturally enabled (the pipeline is pure functions on typed arrays — trivially transferable). We introduce them only when actual performance profiling shows main-thread bottlenecks (likely Phase 10 for high-density effects), not preemptively. YAGNI.
- **Multi-resolution is debounce-first**: Before implementing true LOD switching, a simpler debounce (low-res during drag, full-res on release) gives 80% of the benefit with 20% of the complexity. True LOD + distance-based switching is a future enhancement.