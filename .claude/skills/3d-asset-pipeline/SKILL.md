---
name: 3d-asset-pipeline
description: How 3D models get from their source (Artlist, Blender) to files the web app can load - folders, normalization, optimization with glTF Transform, naming, anchors, the manifest, size budgets and character rules. Use when adding, changing, checking or optimizing any model in assets/ or apps/web/public/models/.
---

# 3D asset pipeline

Models from Artlist and Blender are not ready for the web. They have the wrong scale, the origin in the wrong place, a different orientation and a large file size. This skill says how to turn a source model into one the scene can load. Showing the model is a different job: see `r3f-3d-scene`.

Read these when they apply:
- `references/add-an-asset.md`: the steps to add one model, with commands. Read it when adding or changing a model.
- `references/blender-characters.md`: the rules for the Lego-style characters. Read it when working on a character.

## The flow

```
assets/models/*.glb                 originals (Artlist, Blender). Local only, git-ignored. Never edited.
        |
        |  normalize and optimize   (a command, no AI, reads the manifest)
        v
apps/web/public/models/*.glb        optimized files. The web app serves these. Committed normally.
        |
        v
the scene loads them by manifest id
```

## Principles

- **Originals are never edited.** The optimized file can always be rebuilt from the original.
- **A command does the work.** Processing is deterministic and uses no AI. An agent runs the command and reads its short summary. It does not process models by hand.
- **People decide, the manifest records.** The real size and the orientation of each model are decisions. They live in the manifest, and the command applies them.
- **The scene trusts the output.** It loads only optimized files listed in the manifest, and never fixes scale or orientation itself.

## Folders

| Path | Holds |
|---|---|
| `assets/models/<group>/` | Originals, in groups such as `structure`, `work-area`, `lounge-area`, `decor`, `characters`. Local only, ignored by git, so back them up |
| `apps/web/public/models/` | Optimized models, served by Next.js |
| `apps/web/features/room-scene/assets/manifest.json` | The manifest, read by the command and by the app |

## Normalization

Every optimized model follows the same rules, so the scene can place it with a position and a yaw alone:

- Units are meters.
- The origin is at the center of the base: the lowest point sits at `y = 0`.
- `+Y` is up and the front faces `+Z`.
- Uniform scale only. The manifest gives one real dimension (width, height or depth) and the rest follows.

Artlist output arrives with its longest side equal to 1, its origin at the center and an arbitrary orientation, so every Artlist model needs a `realSize` and, often, a `rotationYDegrees`.

## Optimization

The recommended tool is glTF Transform (`@gltf-transform/cli`, and its programmatic API for the normalization script). It is a command line tool that needs no AI. Adding it is a decision for the change that implements the build command, and it goes in `design.md`.

Typical steps, in order: normalize, remove duplicates and unused data, simplify if the triangle count is over budget, resize and compress textures to WebP, compress the geometry (Draco or meshopt, a decision), then inspect the result. Do not use KTX2 for now, because it needs an external program.

Run `gltf-transform --help` and `gltf-transform optimize --help` for the options of the installed version.

## Manifest

One entry per model. The key is the id the scene uses.

```json
{
  "furniture.sofa": {
    "kind": "furniture",
    "source": "lounge-area/sofa.glb",
    "output": "furniture/sofa.glb",
    "realSize": { "axis": "width", "meters": 1.8 },
    "rotationYDegrees": 0,
    "anchors": ["anchor_seat_left", "anchor_seat_right"]
  }
}
```

| Field | Meaning |
|---|---|
| `kind` | `furniture`, `structure`, `decor` or `character` |
| `source` | The original, relative to `assets/models/` |
| `output` | The optimized file, relative to `apps/web/public/models/`. The URL is `/models/<output>` |
| `realSize` | One real dimension in meters. `axis` is `width` (x), `height` (y) or `depth` (z) |
| `rotationYDegrees` | Turns the model so its front faces `+Z` |
| `anchors` | Node names the model must contain. The build fails if one is missing |
| `clips` | Characters only: the animation names the model must contain |

## Naming

- Files and ids: lowercase kebab-case, for example `office-chair.glb`, `furniture.office-chair`.
- Node and material names use letters, digits and underscores. Never dots or spaces: three.js changes or removes them when it loads the file, and the node can no longer be found by name. Blender adds `.001` to duplicates, so clean those names before export.
- Anchors: `anchor_seat`, `anchor_standing`. Screens: a flat mesh named `screen`. Props attach to named hand nodes.
- Animation clips: `sit_typing`, `sit_idle`, `talk`, `stand_present`, `stand_idle`.

## Size budgets

Starting targets, not yet measured against real rooms. Revise them with data:

- A piece of furniture: up to about 500 KB and 10,000 triangles after optimization.
- A character: about 300 KB, usually under 1,000 triangles.
- All models for the first load of a room: about 5 MB.

The build command prints each model's size and triangle count, and fails when a budget is exceeded.

## Artlist models

- Generate one object at a time on a plain background, not a whole room. The prompts are in `docs/features/ROOM-3D-OBJECTS.md`.
- Image to 3D keeps the style more consistent than text to 3D.
- Expect to set the real size and rotation. Expect heavy meshes to need simplifying.
- Look at the result before accepting it. Check shapes that models often get wrong, such as the number of legs.

## The build command

`pnpm assets:build` is planned (see `docs/ROADMAP.md`). It reads the manifest, and for each model normalizes, optimizes, writes the file to `public/models/`, validates the anchors and clips, and prints a summary. It runs offline and is safe to run again. Until it exists, follow the manual steps in `references/add-an-asset.md`.

## Decisions you do not make alone

Do not choose these, and do not add a dependency, without the change's `design.md` saying so:

- The optimization tool and its packages.
- Draco versus meshopt, and the texture format and maximum size.
- New folders or a different manifest location.

## Before you finish

- Does the original stay untouched, and does the optimized file rebuild from it?
- Is the model in the manifest with a real size and the right rotation?
- Does it sit on the floor with its front facing `+Z`?
- Are the anchors, screen mesh and clips named as agreed, with no dots or spaces?
- Is it within the size budget?
- Are the originals backed up outside git (they are git-ignored)?
