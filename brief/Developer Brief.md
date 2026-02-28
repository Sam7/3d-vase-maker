# Developer Brief for a Web-Based Parametric Vase Builder

## Product intent and scope

The product is a web-based (Next.js + React) interactive “builder” that lets a user generate and visually edit a parametric vase in 3D, using a right-hand inspector panel, a left-side tool strip, and a central 3D viewport (as shown in the provided mockups). The near-term scope is “vase only,” but the architecture must be deliberately modular so that additional templates (e.g., a pen holder, bowl, urn) can be added later without reworking core systems.

Key near-term outcomes:
- A performant, responsive 3D editing experience in-browser with “industry standard” camera manipulation (orbit/pan/zoom).
- A parameter-driven modeling pipeline (sliders + numeric inputs + spline editing) that can regenerate the model reliably.
- Undo/redo that operates on meaningful modeling actions (parameter changes, control-point edits, mode switches).
- A template/preset system that can initialize the current model state from curated starting points.

Key deferred outcomes (but must be enabled by design decisions now):
- Export to a 3D-printable format (likely STL) using a watertight/manifold mesh pipeline—without painting the project into a corner that forces a rewrite when print-grade robustness is required. STL export in three.js exists, but output quality depends heavily on generating a closed, non-self-intersecting solid. 

## Requirements extracted from the mockups

### Global layout and navigation
The mockups show the following top-level layout elements:

- **Top bar**
  - Project title (e.g., “Vase Draft”) with an edit affordance (pencil icon).
  - “Credit” indicator (e.g., “Credit: 70”).
  - A prominent **Export** button.

- **Left vertical toolbar**
  - A **Templates** button (vase icon) that opens a “Start with Templates” modal.
  - A **camera orientation cube** (shows faces such as Top/Left/Front).
  - Common viewport controls (zoom in/out) and additional toggles (icons suggest view/material/visibility toggles).
  - Editing controls: selection/interaction tool plus **undo/redo** (and what appears to be multi-step history navigation).

- **Center viewport**
  - Main 3D vase display, shaded with lighting and ground reference (or shadowing) as in the mockups.
  - Interactions must follow the “industry standard” camera control scheme.

- **Right inspector panel**
  - A primary section heading: **Shape&Surface**.
  - Collapsible subsections for cross section, body shape, transforms, surface effects, and vase mode.

### Industry-standard viewport controls
The behavior expected by the user matches the standard OrbitControls mapping in three.js:
- Orbit: left mouse drag (or one-finger touch).
- Zoom: mouse wheel / middle mouse (or two-finger pinch).
- Pan: right mouse drag (or modifier + left mouse, or two-finger move). 

The mockups also show a **view cube**; in a React Three Fiber setup, a typical implementation is a small overlay gizmo that visualizes and can control camera orientation (e.g., a view cube / viewport gizmo helper pattern). 

### Template selection modal
The “Start with Templates” modal presents a grid of template cards with an image and a title (examples shown):
- Pear-Shaped Vase
- Vertical Spiral Bowl
- Voronoi Square Pen Holder
- Double Spiral Pedestal Vase
- Twisted Polygon Urn
- Low Poly Pot Vase
- Spiral Hydria Vase

Functional requirements:
- Open/close modal.
- Selecting a card initializes a new param set (and likely switches the “current template type”).
- Templates must be data-driven so additional templates can be added without hardcoding UI layouts.

### Right panel parameter groups (as shown)

**Cross Section Shape**
- Options: Default, Draw, Polygon, Wave, Free Shape.
- Polygon mode includes **Edge Number** (slider + numeric input).
- Wave mode includes:
  - Wave Option: Smooth vs Straight
  - Quantity (slider + numeric input)
  - Amplitude (slider + numeric input)

**Body Shape**
- Options: Default, “Draw It >” (navigates into a spline editor view).

**Shape Transform**
- Options: None, Twist.
- Twist includes **Twist Angle** slider with a numeric entry field.

**Surface Effects**
- Options: None, Strip, Voronoi, Low poly.
- Strip includes:
  - Strip Style: Single vs Double
  - A parameter labeled “Spiral Vase” (slider + numeric input)
  - Width, Height, Density (sliders + numeric inputs)
- Voronoi and Low poly appear as selectable effect modes (detailed parameters are not fully visible in all mockups, but the architecture must allow per-effect parameter panels).

**Vase Mode**
- Options: Normal, Spiral Vase
- Includes an additional slider parameter below mode selection (label not shown in the crops, but clearly a numeric control tied to vase mode).

### Spline editor view
When “Draw It >” is selected, the right panel becomes a dedicated editor:
- Title: “Draw Vase Spline” with back navigation.
- A grid canvas with a spline curve and draggable control points.
- A “Shape Style” toggle in the canvas header (icons suggest curve vs corner/polyline modes).
- Explicit **Point Position (mm)** entry fields (X and Y).
- A canvas tool strip including add/remove/reset-like controls, pen/hand tools, zoom in/out, and toggles (including a grid toggle).

Requirements:
- Add/move/remove control points.
- Snap or constrain behavior is not explicitly shown, but the grid and mm inputs imply at least optional grid snapping and stable unit scaling.
- Changes in the spline editor must immediately (or near-immediately) update the 3D model preview subject to performance constraints.
- Spline editor actions must participate in undo/redo.

## Recommended web stack and libraries

### Next.js + React architecture constraints
Because WebGL rendering depends on browser APIs, the 3D viewport and spline editor should be implemented as **Client Components** in Next.js (i.e., “use client”), leaving non-interactive shell/UI as Server Components where appropriate. Next.js explicitly recommends Client Components when state, event handlers, lifecycle hooks, or browser-only APIs are needed. 

If dynamic import is used to avoid server-side rendering of WebGL-heavy components, Next.js supports `next/dynamic` with `ssr: false` for client-only loading, but it must be used from a Client Component boundary (and not inside Server Components). 

### 3D rendering: three.js + React Three Fiber
For a Next.js + React setup, the most natural choice is:
- **three.js** for WebGL rendering primitives and geometry/maths. 
- **React Three Fiber (R3F)** as the React renderer for three.js, enabling the 3D scene to be composed as reusable React components that respond to state changes. 

R3F includes explicit guidance for Next.js usage; in particular, if you encounter untranspiled three.js ecosystem addons, the docs recommend adding `three` to `transpilePackages` in `next.config.js` for newer Next versions. 

Camera controls:
- Use `OrbitControls` (three.js) for the industry-standard interactions described above.   
- If using R3F, consider helper wrappers and camera gizmos from the R3F ecosystem (“drei” patterns), but keep them encapsulated so they can be swapped if needed. 

### UI components: accessible primitives with a custom skin
The mockups show a custom dark UI; the best approach is to build your own styled components on top of accessible primitives.

- **Radix Primitives** provide low-level, accessible UI primitives (dialogs, sliders, collapsible sections, etc.) that can be skinned to match the mockups. Their dialog pattern and keyboard interactions are well-specified and useful for the Templates modal and other overlays. 

### State management and undo/redo
You need three distinct state “layers”:
1. **Authoring state** (the param model: template id, spline control points, effect params, etc.)
2. **Derived geometry** (generated meshes / BufferGeometries for preview/export)
3. **UI state** (which panel is open, modal visibility, selected tool)

A lightweight store approach works well for param state:
- **Zustand** is designed as a small, fast, hook-based state store, suitable for interactive tools. 
- For undo/redo, use a parameter-history approach (store param deltas or snapshots; regenerate geometry), and integrate an undo/redo middleware such as **zundo** (time-travel utilities like undo/redo/clear). 

### 2D spline editor implementation
You can build the spline editor with Canvas or SVG, but the mockup resembles a canvas-based editor with pan/zoom and interactive nodes. Two viable approaches:

- **react-konva / Konva**: React bindings for a canvas scene graph, designed for complex interactive canvas graphics with events, drag/drop, and layered rendering. This matches a spline editor’s needs well. 
- **Fabric.js**: another interactive canvas library with an object model and performance features like skipping offscreen objects (useful if the editor becomes complex). 

Given the spline editor is not just drawing but structured editing (control points, constraints, grid, coordinate readouts), Konva’s React-first integration is typically the smoother fit in a React codebase. 

image_group{"layout":"carousel","aspect_ratio":"16:9","query":["three.js OrbitControls pan zoom rotate diagram","react three fiber gizmo viewcube","react-konva grid editor control points","three.js LatheGeometry vase example"],"num_per_query":1}

## Geometry engine and data model

### Core modeling approach: parametric surface / lathe-based vase
For a vase builder, the fundamentals map cleanly to a “lathe” concept:
- A 2D profile curve (radius vs height) is revolved around an axis to produce an axially symmetric surface.
- three.js explicitly provides **LatheGeometry** for shapes with axial symmetry “like vases,” rotating around the Y axis. 

However, the features in the mockups go beyond a pure lathe:
- Cross-section modes like Polygon and Wave imply the radius varies as a function of angle (θ), not just height (y).
- Twist implies the cross-section rotates progressively along height.
- Surface effects like Strip/Voronoi imply additional high-frequency surface detail (possibly requiring displacement, instancing, or boolean operations).

Therefore, plan for a **custom parametric mesh generator** (even if it starts by leveraging LatheGeometry conceptually). three.js provides **ParametricGeometry** for generating meshes from parametric surfaces (u, v → position), which aligns well with a (height, angle) parameterization. 

### Suggested internal representation
Define a “Template” as a param schema + generator pipeline:

- **TemplateParams**: serializable numbers/booleans/enums/arrays (control points).
- **TemplateDefinition**: UI metadata (labels, ranges, defaults) + a generator function.
- **Generator pipeline**:
  1. Base surface generation (outer surface from profile spline + cross-section function).
  2. Structural transforms (twist, spiral-mode mapping).
  3. Surface effects (strip/voronoi/low-poly) as composable modifiers.
  4. Solidification (wall thickness, rim/bottom closure) for print-grade mesh later.

To prepare for STL export, keep consistent world units (mm implied by the spline editor) and maintain a clear “model space” coordinate system.

### Why derived geometry must be treated as a cache, not primary state
three.js performance is closely tied to **BufferGeometry**, which stores vertex data in GPU-friendly buffers. 
Typed arrays used by BufferAttributes are fixed-size; frequent reallocation is costly, and resizing isn’t possible without creating a new array. This is a known best practice: avoid buffer creation when possible. 

Implication for architecture:
- **Undo/redo should operate on param state**, not on raw vertex buffers.
- Geometry should be regenerated (or incrementally updated) based on param state changes, using caching and multi-resolution strategies.

### Surface effects: anticipated modeling complexity
- **Low poly** can be achieved via coarse tessellation or a deliberate simplification pass. three.js offers **SimplifyModifier** for geometry simplification; it is also positioned as useful for automatic LOD generation. 
- **Strip** appears to generate repeating ridge/cut patterns that can become extremely dense (as shown by the high “Density” and large “Spiral Vase” values). This should be treated as a potentially high-poly generator requiring careful performance handling (see next section).
- **Voronoi** on a curved surface usually starts with 2D Voronoi generation, then mapping onto surface coordinates. D3 provides **d3-delaunay** as a fast Voronoi/Delaunay library. 
  The difficult part is not generating Voronoi cells—it’s converting them into clean, printable 3D cutouts/reliefs on a curved solid.

If you expect to do print-grade Voronoi cutouts, you will likely need robust “solid” operations (booleans/thickening/repair). See “Print-grade geometry path” below.

### Print-grade geometry path options (enable now, implement later)
An STL file is essentially a triangulated surface description; correct slicing generally requires a **closed, connected surface** and avoidance of self-intersections and inconsistent normals. 
three.js provides **STLExporter** to export meshes (and merges multiple children into a single mesh in the output). 

To avoid a rewrite later, decide early on whether “print-grade solid modeling” will rely on:
- **Mesh-first + repair**: generate triangle meshes directly and later add manifold checks/repair tooling.
- **WASM CAD / manifold boolean backend**: use a robust boolean/manifold library for operations like hollowing, union/subtract for cutouts, and validating solids.

Notable backend candidates:
- **Manifold (WASM/JS)**: positioned as a geometry library dedicated to creating and operating on manifold triangle meshes; its documentation discusses boolean operations on solids. 
- **OpenCascade.js**: a WebAssembly port/bindings of the OpenCascade CAD kernel, intended for building CAD applications in-browser. This is powerful but heavier to integrate. 
- **OpenJSCAD modeling**: provides constructive solid geometry (CSG) boolean operations (`union`, `subtract`, `intersect`) in JavaScript. 

Booleans are notoriously sensitive to input mesh quality; guidance from the three.js community highlights that reliable boolean operations typically require **manifold/watertight inputs**, and edge cases are common. 
That’s precisely why choosing a “solid backend” strategy early reduces risk later.

## Performance strategy for high polygon models

### Performance goals
- **During interaction (dragging sliders, moving control points)**: maintain a stable frame rate and keep the UI responsive (no long main-thread stalls).
- **After interaction (mouse up / slider commit)**: refine to a high-quality mesh in the background.
- **Prevent runaway settings**: protect the UI from combinations that create extreme vertex counts (very high density + fine tessellation + voronoi + twist).

### Rendering-side performance basics (high confidence, low risk)
- Use **BufferGeometry** everywhere; it is the intended geometry representation and reduces the cost of feeding data to the GPU. 
- Prefer **indexed geometry** when possible so vertices are shared between triangles via the `index` buffer. 
- Use **InstancedMesh** when drawing many repeated elements with the same geometry/material; instancing reduces draw calls and improves performance. This is a strong fit for strip patterns or repeating “rib” elements during preview. 
- Use an explicit **LOD** strategy in the viewport so distant or “editing” states render a lower detail mesh and switch to higher detail when appropriate. three.js provides an LOD component for distance-based detail switching. 

### Generation-side performance: multi-resolution and staged computation
The performance bottleneck in a parametric editor is often not the GPU draw cost, but CPU time generating/updating geometry—especially when parameters change rapidly.

A practical staged approach:
- **Editing mesh (fast)**: low radial segments, low height segments, simplified effects.
- **Preview mesh (medium)**: moderate tessellation, still interactive.
- **Final viewport mesh (high)**: higher tessellation, computed after a debounce or on interaction end.
- **Export mesh (highest / print-grade)**: separate pipeline later (solid backend + validation), not blocking the viewport.

Supporting rationale:
- Avoid frequent buffer reallocations. Typed arrays can’t be resized; when capacity is exceeded you must allocate a new array, which is expensive. 
- Therefore, either (a) pre-allocate worst-case buffers for the interactive tier, or (b) generate tiers with predictable bounded sizes and swap them.

### Off-main-thread work: workers and (optional) offscreen rendering
For expensive geometry builds (high-density Strip, Voronoi, or future templates), move computation off the main thread:
- **Web Workers** can compute vertex buffers, indices, and metadata asynchronously, then transfer ArrayBuffers back to the main thread (transferable objects) for BufferGeometry construction.
- Consider OffscreenCanvas only if you need to move *rendering* itself off-thread; it can improve responsiveness for complex scenes but increases integration complexity in a React UI. web.dev provides a three.js OffscreenCanvas worker example and highlights practical gotchas. 
- If you want OffscreenCanvas with R3F specifically, there is an experimental `react-three-offscreen` package that renders an R3F scene in a worker; treat it as optional/future-hardening rather than core MVP. 

Recommended MVP stance:
- Keep **rendering on the main thread** (simpler integration with React layouts and right-panel UI).
- Offload **geometry generation** and heavy computations (Voronoi, mesh boolean preparation, simplification) to workers as needed.

### Asset and bandwidth considerations (future-proofing)
- STL exports can become extremely large because curved surfaces are approximated by triangles; users often increase triangle counts to reduce approximation error, which increases file size. 
- For future template previews, if you ship prebuilt meshes (e.g., template thumbnails or sample meshes), consider mesh compression/optimization tooling such as **meshoptimizer**, which provides algorithms to reduce mesh complexity and storage overhead. 
  (This is more relevant if you later introduce glTF assets for template previews rather than fully procedural generation.)

## Modularity and extensibility to new templates

### Core modular principle
Everything should be built around a shared “parametric model kernel” and a plug-in style template registry:

- A **TemplateDefinition** describes:
  - `id`, `name`, template thumbnail asset
  - Param schema (defaults, min/max/step, UI grouping)
  - Generator pipeline hook(s)

- The **UI** is driven by param schema:
  - Right panel sections are generated dynamically from schema groups (Cross Section, Body Shape, Transform, Effects, Mode).
  - Each control (slider + numeric input) binds to a typed param in the store.

This is how you avoid hardcoding “vase-only” UI that becomes unmaintainable when you add “pen holder” or “bowl” later.

### Shared editing primitives (reused across templates)
Design the system so the following modules are template-agnostic:
- Viewport and camera controls (OrbitControls + view cube overlay). 
- Undo/redo middleware and command boundary rules (parameter-level history). 
- Spline editor component (used for “body profile” now; later could define other profiles or paths). 
- Effect system (a consistent interface for “SurfaceEffect plugins” that can be enabled/disabled and expose params).
- Export pipeline interface (even if Export is stubbed now, it should call a template-provided `buildExportMesh()` later).

### What “template extensibility” means concretely
A “pen holder” or “bowl” should be addable as:
- A new TemplateDefinition with:
  - A base generator (could still be lathe-like, or could be extrusion-based—three.js supports extrusion from shapes via ExtrudeGeometry). 
  - A set of supported effects (reusing Strip/Voronoi/Low Poly where appropriate).
  - Optional dedicated editor(s) (e.g., a 2D cross-section shape editor).

The key is that the app shell (viewport + right panel + history + template modal) does not need to change.

## Technical risks, complexities, and early mitigation

### Risk: non-manifold/self-intersecting geometry (especially with twist + high amplitude/wave + voronoi)
Why it matters:
- Slicers and print workflows assume solids that are closed and non-self-intersecting; STL itself does not enforce validity, but reliable slicing generally requires a closed surface. 
- Boolean operations and advanced surface cutouts often require watertight/manifold meshes to behave reliably. 

Mitigation to implement early (even if export is later):
- Put **param guard rails** in the schema (min wall thickness, max amplitude relative to radius, max twist per height, max density at a given tessellation).
- Add **real-time validation** flags: detect negative radii, inverted normals, self-intersection heuristics, and surface closure checks.
- Decide now whether print-grade solids will eventually be handled by a manifold/CSG backend (Manifold / OpenCascade.js / OpenJSCAD) and design the geometry pipeline boundaries accordingly. 

### Risk: runaway polygon counts and UI freezes
This is visibly plausible from the mockups: Density and Spiral values can become very large, producing lattice-like detail.

Mitigation:
- Multi-resolution meshes as described above.
- Worker-based geometry builds for expensive settings. 
- Use InstancedMesh for repeated preview components where feasible. 
- Consider distance-based LOD switching in the viewport. 
- Avoid unnecessary buffer reallocations and full rebuilds while dragging. Typed arrays cannot be resized in place; repeated allocations are expensive. 

### Risk: Next.js rendering boundaries and build issues
Challenges you should assume:
- WebGL components must be Client Components; do not attempt to SSR the 3D canvas. 
- Some three.js ecosystem packages may require transpilation configuration in Next.js; R3F documents a Next.js approach via `transpilePackages`. 
- If you use `next/dynamic` with `ssr: false`, ensure it’s done within client boundaries. 

Mitigation:
- Establish a clean `app/` structure where the “builder page” is mostly server-rendered UI shell, but the actual builder canvas + inspector are a dedicated client component subtree.
- Add CI checks for production builds early, because dev-mode can hide bundling/transpile issues.

### Risk: implementing Voronoi “for real” on a curved solid
Generating Voronoi cells is straightforward with d3-delaunay, but turning those cells into clean 3D geometry on a curved, twisted surface with thickness is the hard part. 

Mitigation:
- Treat Voronoi in MVP as either:
  - a purely visual preview (shader/displacement) while the *print-grade* version is deferred, or
  - a constrained geometry operation with strict bounds and an eventual solid backend.
- If you choose a solid backend, prototype the boolean/cut workflow early on a simplified cylinder/vase to validate feasibility. Libraries exist, but boolean robustness varies and typically expects manifold inputs. 

### Risk: mesh post-processing and normals
When generating low poly or faceted looks, you may need to split edges and control normals for the desired appearance (and to avoid shading artifacts). three.js provides modifiers such as EdgeSplitModifier for splitting faces at sharp edges. 

Mitigation:
- Separate “visual normals pipeline” (for viewport aesthetics) from “export geometry pipeline” (for watertight solids).
- Ensure any mesh welding/vertex merging steps are explicit and configurable (BufferGeometryUtils includes mergeVertices). citeturn9search3