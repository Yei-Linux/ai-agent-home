# Blender tools

Scripts that use Blender without opening its interface. They only read the models. They never modify an original.

## Preview sheets of the object models

Makes one picture per model with five views: the four sides and the top. Each view says which side of the model the camera sees, so the front of a model can be found by looking at it.

```
python3 tools/blender/preview_models.py
python3 tools/blender/preview_models.py desk sofa
```

Without names it renders every model in `assets/models/`, except the characters. The pictures go to `assets/models/previews/`, which git ignores like the rest of `assets/models/`.

### Requirements

- Blender. It was tested with 5.2. The default path is the macOS one, `/Applications/Blender.app/Contents/MacOS/Blender`. Use `--blender <path>` for another install.
- Python 3 with Pillow (`pip install pillow`).

### Files

| File | Runs in | Does |
|---|---|---|
| `preview_models.py` | Python | Finds the models, calls Blender for each one and builds the sheet |
| `render_views.py` | Blender | Imports one `.glb` and renders its five views |
| `make_sheet.py` | Python | Joins the five views into one labeled sheet |

### How to read a sheet

The models are glTF files: `+Y` is up, and the scene wants the front of an object to face `+Z`.

- The first four pictures are taken from an elevated camera on the side named in the label (`+Z`, `+X`, `-Z`, `-X`). "Sees the +X face" means the camera is on the `+X` side, looking at the model.
- The fifth picture is from above. The bottom of the picture is `+Z` and the right is `+X`, like a floor plan seen from the `+Z` side.
- The front of a chair is the side where its seat shows from the front. The front of a screen is the side with the glass. The front of a desk is the side where a person sits.
- The camera is orthographic and uses the textures of the model, so shapes are not distorted by perspective.

The front and the real size of each model, decided from these sheets, are in `docs/features/ROOM-3D-OBJECTS.md`.

### Why the camera positions are converted

Blender uses `+Z` as up, and its importer turns the glTF axes into `(x, -z, y)`. `gltf_to_blender_horizontal` in `render_views.py` does that conversion, so the labels use the glTF axes the project uses everywhere else.
