---
name: r3f-3d-scene
description: Practices for the React Three Fiber 3D room scene, including the feature structure, the data-driven room layout, loading optimized models, animated characters driven by agent state, interaction and accessibility, camera, lighting, performance and Next.js integration. Use when working on the 3D scene, placing objects, loading models or animating characters in apps/web.
---

# React Three Fiber scene

The goal is a 3D room that looks good, runs smoothly and that a person can read and change later. Follow the principles first. The layout below is the usual shape, not a closed list.

Read these when they apply:
- `references/example-scene.md`: example code for the scene, a layout-driven room and an animated character. Read it before writing scene code.
- `references/room-layout.md`: the format of the room layout (where each object goes). Read it when placing or moving objects.
- `3d-asset-pipeline` skill: how models are prepared before the scene can load them.
- `docs/features/ROOM-3D-OBJECTS.md`: the object inventory and the color palette.

## Principles

- **The scene is presentation.** It reads state and never owns it. A 2D fallback must remain possible.
- **The room is data.** A layout describes what goes where. The scene renders it. Never hard-code positions in components.
- **Logic is separate from rendering.** Layout resolution and animation choice are pure functions that tests can run without WebGL.
- **Agents never touch meshes.** They emit validated UI actions, and the scene reacts to state.
- **Models arrive ready.** The scene loads optimized models from `public/models/` and trusts the manifest. It does not fix scale or orientation.

## Typical layout

```
apps/web/features/room-scene/
├── index.ts                  public API of the feature
├── room-scene.lazy.tsx       client wrapper that loads the scene without server rendering
├── room-scene.tsx            the Canvas: camera, lights, and the room
├── layout/                   room layout types, validation, the default layouts, and a pure resolver
├── assets/                   the manifest (JSON) and a typed hook that loads a model
├── furniture/                components per kind of object (workstation, sofa, shelf)
├── characters/               character component, appearance, and the pure animation-state function
├── screens/                  screen surfaces that show Workspace components
├── camera/                   camera rig and focus transitions
├── lighting/                 lights and environment
└── fallback/                 the 2D alternative: agents and screens as focusable DOM
```

This is a guide. Other folders are fine when the work calls for them, if they follow the same principles. Create only what the current change needs. Do not create empty files or folders ahead of need.

## What each part holds

| Part | Holds | Must not hold |
|---|---|---|
| `room-scene.lazy.tsx` | `"use client"` and a dynamic import with server rendering off, plus the loading state | Scene logic |
| `room-scene.tsx` | The `Canvas`, camera, lights, `Suspense`, and the room | Business state, data fetching |
| `layout/` | Layout types, validation, default layouts, a pure function that turns layout plus state into placements | React or Three.js code |
| `assets/` | The manifest and the typed loader hook | Scale or orientation fixes |
| `furniture/` | One small component per kind of object, receiving a placement | Layout decisions |
| `characters/` | The character component, appearance, and `clipFor(posture, status)` | Fetching agent data |
| `screens/` | The screen surface and how it shows a registered Workspace component | The Workspace components themselves |
| `camera/`, `lighting/` | Camera rig and focus transitions, lights and environment | Object placement |
| `fallback/` | The 2D alternative with the same information | Three.js code |

## Dependency rules

- The scene receives agents, layout and callbacks as props. It does not fetch data.
- Other features import the scene only through its `index.ts`.
- Pure logic (`layout/`, `characters/animation-state.ts`) never imports React or Three.js.
- A 3D component never imports another feature's internals.

## How to build a scene feature

1. Read the change's specs and `design.md`, and the main specs in `openspec/specs/`.
2. Define or update the layout data and its validation (`references/room-layout.md`).
3. Make sure each model is in the manifest and optimized (`3d-asset-pipeline`).
4. Write the pure logic first, with tests: layout resolution and animation state.
5. Build the furniture components from placements.
6. Build the character component and connect it to the animation state.
7. Add interaction, the camera focus, and the 2D fallback.
8. Check performance, accessibility and the empty and error states. Run test, lint, typecheck and format check.

## Loading assets

- Load models with the loader hook and preload the ones every room needs. Loaded models are cached, so the same URL is fetched and parsed once.
- Wrap the scene in `Suspense` with a visible fallback.
- Load only optimized models from `public/models/`, listed in the manifest. Never load a file from `assets/`.
- Find named nodes (anchors, screen meshes, hand nodes) by name. The names come from the asset pipeline.
- Handle a failed load. The scene must not crash the page.

## Room layout

- Positions are in meters, +Y is up, and objects face +Z unless the layout rotates them.
- A workstation (desk, chair, monitor, keyboard, mouse) is one layout entry, not five.
- Slots decide where agents sit or stand. See `references/room-layout.md`.
- Validate a layout before rendering. An invalid layout shows the fallback and an error, not a broken scene.

## Characters and animation

- Clone each character with `SkeletonUtils.clone`, so every agent has its own skeleton and animation state. Without it, two agents using one model move together.
- Clone materials before tinting, so changing one agent's colors does not change another's.
- Play clips with `useAnimations`. Choose the clip with the pure function `clipFor(posture, status)`. Clip names: `sit_typing`, `sit_idle`, `talk`, `stand_present`, `stand_idle`.
- Cross-fade between clips (about 0.2 to 0.3 seconds). Loop continuous clips. Play one-shot gestures once, hold the last frame, and return to idle.
- Re-render React only when the agent's status changes, never every frame.
- Align the character to its seat or standing anchor, and face it toward its target with the yaw from the layout.
- Attach props, such as the tablet, to a named hand node.
- Appearance (hair, clothes, colors) is configuration. Toggle optional parts with `visible`. Do not create a model per agent.
- With `prefers-reduced-motion`, show a still idle pose and avoid camera animation.

## Screens and interaction

- Monitors and the wall display are named flat surfaces. Show registered Workspace components on them (HTML overlay or render target).
- Clicking a screen focuses the camera and opens the full component for real work.
- Keep the number of interactive meshes small. Show a pointer cursor and a visible highlight on hover and focus.
- Every action available in 3D has a keyboard-accessible equivalent in the 2D fallback. A canvas is invisible to screen readers, so the same information and actions must exist as real DOM elements.

## Camera

- The camera is fixed in change `room-3d-scene`. First-person walking is a separate change (`room-walkthrough`). Do not add camera movement to a change that does not decide it.
- Limit rotation and zoom so the room never shows empty space. Move between the overview and a focused screen with smooth damping.

## Lighting and color

- Light physically based materials with a small environment map. Without one, metallic materials render black.
- Prefer few lights and soft or baked shadows. Enable real-time shadows only where they matter.
- Keep the palette from `ROOM-3D-OBJECTS.md`. Cap the pixel ratio (for example `dpr={[1, 2]}`).

## Performance

- Never call `setState` in the frame loop. Mutate through refs and use the frame delta.
- Never create objects, vectors or materials inside the frame loop. Reuse them.
- Share geometries and materials between copies of an object.
- Toggle `visible` instead of mounting and unmounting meshes that come and go.
- Use `frameloop="demand"` only when the scene can be still. Animated characters usually mean it renders continuously.
- Instancing pays off with hundreds of copies. A few desks and chairs do not need it.
- Use `PerformanceMonitor` to lower the pixel ratio when the frame rate drops.
- Measure with `renderer.info` (draw calls, triangles) and record the numbers in the change. Starting targets, still to be measured: about 150,000 triangles, about 100 draw calls, and about 5 MB of models for the first load of a room.

## Next.js integration

- The `Canvas` is client-only. Load it through a client wrapper with a dynamic import and server rendering off.
- Detect missing WebGL, and show the fallback instead of an empty canvas. Wrap the scene in an error boundary.
- React 19 needs React Three Fiber v9.

## Decisions you do not make alone

Do not choose these, and do not add a new dependency, without the change's `design.md` saying so:

- `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three`. None is installed yet.
- Any helper library: state, post-processing, physics, a camera library, an animation library, performance tooling.
- The control scheme and the interaction key of the first-person walk (change `room-walkthrough`).
- Draco versus meshopt compression.

## Testing

- Unit test the pure logic: layout validation and resolution, `clipFor`, appearance rules.
- Test that every manifest entry points to an existing optimized file within the size budget.
- Do not test WebGL rendering in jsdom. Test the 2D fallback with React Testing Library.
- Check the scene visually by running the app. Screenshot tests are a decision for the design.

## Before you finish

- Is the room driven by validated layout data, with no hard-coded positions?
- Does every character have its own clone and its own materials?
- Does anything allocate or call `setState` every frame?
- Does the 2D fallback offer the same information and actions, usable with the keyboard?
- Does a failed model load or missing WebGL leave the page usable?
- Did you record the draw calls and triangle count?
- Did test, lint, typecheck and format check pass?
