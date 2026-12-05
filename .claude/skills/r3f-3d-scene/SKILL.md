---
name: r3f-3d-scene
description: Practices for the React Three Fiber 3D room scene, GLB assets and animated characters. Use when working on the 3D scene, loading models, placing objects or animating characters.
---

# React Three Fiber scene

Read `docs/features/ROOM-3D-OBJECTS.md` for the object inventory and palette.

## Principles

- The scene is presentation. It reads state and never owns it. A 2D fallback must remain possible.
- The scene is data-driven: a room layout describes slots and the scene fills them. Do not hard-code positions per object.
- Agents never touch meshes. They emit validated UI actions, and the scene reacts to state.

## Loading assets

- Load GLB files with the loader hooks and preload the ones every room needs.
- Wrap the scene in Suspense and show a fallback.
- Expect assets to need normalization: Artlist output has its longest side equal to 1 and its origin at the center. The target is meters, origin at the base, +Y up, front facing +Z. Normalize in the asset pipeline, not with scattered scale values in components.
- Compress GLB files (Draco or meshopt) before they are served. Watch file size: one oversized asset can dominate load time.
- Find named nodes (anchors, screen meshes) by name. Keep the names from the inventory.

## Performance

- Never create objects, vectors or materials inside the frame loop. Reuse them.
- Keep the frame loop code minimal. Animate through refs, not through React state.
- Use instancing for repeated objects such as desks, chairs and shelves.
- Render on demand when nothing is moving, instead of every frame.
- Prefer baked or few lights. Shadows are expensive: enable them only where they matter.
- Dispose geometries, materials and textures you create when they are no longer needed.
- Set a budget for triangles and texture memory per room and measure against it.

## Screens

- Monitors and the wall display are named flat surfaces. Show registered Workspace components on them, with HTML overlays or render targets.
- Clicking a screen focuses the camera on it and opens the full component for real work.

## Characters

- Characters share one skeleton so animations work for all of them.
- Animations are named clips: `sit_typing`, `sit_idle`, `talk`, `stand_present`, `stand_idle`.
- Drive the animation from the agent's state through a mixer. Cross-fade between clips.
- Appearance (hair, clothes, colors) is configuration. Do not create a new model per agent. Clone materials before tinting so agents do not change each other.

## Camera

- The camera is fixed or limited as decided in the design. Do not add free exploration without a change that decides it.

## Before you finish

- Does it hold the frame rate with the full room loaded?
- Do assets load with a visible fallback and fail gracefully?
- Is anything allocated every frame?
- Does the 2D fallback still show the same information?
