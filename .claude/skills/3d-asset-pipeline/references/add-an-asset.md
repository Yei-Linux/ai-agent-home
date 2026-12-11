# Add an asset

Steps to add or change one model. Use them until `pnpm assets:build` exists, and keep following the same order afterwards.

## 1. Save the original

Put the file in `assets/models/<group>/` with a kebab-case name, for example `assets/models/work-area/office-chair.glb`. Do not edit it afterwards.

Some existing originals have typos in their names (`cuverd-monitor.glb`, `cofee-table.glb`). Do not rename them as a side effect. The manifest's `source` field maps the original to a clean id and output name.

## 2. Look at it

Open it in Blender or any glTF viewer. Note three things:

- Which direction is its front?
- How big is it really? Pick one dimension in meters (a sofa about 1.8 m wide, a desk about 1.4 m wide).
- Does it look right? Count its parts (a desk has two legs). If it is wrong, regenerate it. Do not fix a shape problem in code.

## 3. Add the manifest entry

Edit `apps/web/features/room-scene/assets/manifest.json`:

```json
"furniture.office-chair": {
  "kind": "furniture",
  "source": "work-area/office-chair.glb",
  "output": "furniture/office-chair.glb",
  "realSize": { "axis": "height", "meters": 1.0 },
  "rotationYDegrees": 90,
  "anchors": ["anchor_seat"]
}
```

## 4. Build

With the command:

```
pnpm assets:build
```

Read the summary: size before and after, triangle count, and any budget failure. The command also stops if an anchor or clip listed in the manifest is missing.

Without the command, inspect and optimize by hand with glTF Transform, then normalize with the script once it exists:

```
gltf-transform inspect assets/models/work-area/office-chair.glb
gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress webp
```

Check the options of the installed version with `gltf-transform optimize --help`.

## 5. Fix what the summary shows

| Problem | What to do |
|---|---|
| Over the triangle budget | Simplify the geometry, or regenerate the model at lower quality |
| Over the size budget | Lower the maximum texture size, or simplify |
| A missing anchor or clip | Add the node in Blender and export again. Do not invent it in code |
| It faces the wrong way in the scene | Change `rotationYDegrees` and rebuild |
| It is the wrong size in the scene | Change `realSize` and rebuild |

## 6. Check it in the scene

Load it by its manifest id in the scene and look at it next to the other objects. Check that it sits on the floor, faces the right way and has the right size.

## 7. Commit

- The original goes through Git LFS. Run `git lfs ls-files` and confirm it is listed.
- The optimized file in `public/models/` and the manifest are committed normally.
- Use the `git-commit` skill, and commit the manifest change and the model together.
