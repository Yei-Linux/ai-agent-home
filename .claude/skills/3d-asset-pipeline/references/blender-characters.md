# Blender characters

Rules for the Lego-style characters, male and female, made in Blender. Read this when preparing or changing a character.

The base models are in `assets/models/characters/`. They are small (about 700 triangles) and use flat colors. They need work before they can be animated:

- The pivot of each part is at its center, not at its joint, so an arm would swing around its middle.
- The parts are siblings under one root. A hand is not a child of its arm.
- There is no skeleton and no animation.
- The gold material has no metallic value set, and glTF reads that as fully metallic.
- The eyes sit flush with the face and can flicker.
- The model has Greek-themed parts (laurel, sandals, gold belt) that do not match the office design.

The tasks that fix these are in `docs/ROADMAP.md`.

## Where this fits

This work is separate from app development. It happens in Blender, before a character enters the pipeline:

```
Blender work (scripts in tools/blender/)
   -> a new original GLB in assets/models/characters/
   -> the 3d-asset-pipeline (manifest, build)
   -> the scene
```

- It does not depend on the web code. It can be done at any time, in parallel with development.
- The scene does not wait for it. The first 3D change can show the current static characters, and the animated ones replace them later, because the names, clips and skeleton are already fixed here.
- It is tracked in `docs/ROADMAP.md` (tasks 18 to 24). It changes no product behavior, so it does not need an OpenSpec change.

## Skeleton

- One skeleton shared by the male and the female, so every animation works on both.
- The parts are rigid. Each part is parented to one bone, with no skin weights.
- Pivot of each part: at its joint. The shoulder for an arm, the hip for a leg, the neck for the head.
- Hierarchy:

```
Root
└── Hips
    ├── Torso
    │   ├── Head
    │   ├── Arm_L
    │   │   └── Hand_L
    │   └── Arm_R
    │       └── Hand_R
    ├── Leg_L
    │   └── Foot_L
    └── Leg_R
        └── Foot_R
```

- Node and bone names use letters, digits and underscores only. No dots or spaces.

## Parts and appearance

- Hair, glasses, headphones and other accessories are separate nodes, so the scene can show or hide them.
- Share material names across characters (`Lego_Skin`, `Lego_Torso`, `Lego_Leg`, `Lego_Hair`) so appearance can be applied by name.
- Set metallic to 0 explicitly unless the material is meant to be metal.
- Let the eyes and mouth stand out from the face by a small amount, to avoid flicker.

## Export

- Apply transforms before export: scale 1, rotation 0.
- The origin is at the feet. Model the front the usual Blender way, and export with +Y up, so the character faces `+Z` in the file.
- Export every action as its own clip. Each action is a clip named exactly as agreed.

## Animations

Clip names: `sit_typing`, `sit_idle`, `talk`, `stand_present`, `stand_idle`.

- The animation stays in place. The root does not travel.
- Loops start and end on the same pose, so they repeat without a jump.
- 30 frames per second. Short clips, roughly one to four seconds.
- A neutral rest pose.
- The Lego style has no elbows or knees. Move the arms from the shoulders and the legs from the hips. Check that a seated character's hands reach the keyboard, and adjust the pose, not the model.
- Props, such as the tablet, are separate models attached to a hand node at runtime.

## Scripts

The Blender Python scripts for fixing the characters (pivots, hierarchy, the shared skeleton) and for generating the base animations are planned in `docs/ROADMAP.md`. They live in `tools/blender/` and run without opening the interface:

```
blender --background character.blend --python tools/blender/script.py
```

Generated animations are a starting point. Open them in Blender, check them visually and adjust by hand.

## After export

- Add the character to the manifest with `kind: character` and its `clips`. The build fails if a clip is missing.
- Check that a seated character lines up with the chair's `anchor_seat` in the scene, and that both genders share the same skeleton.
