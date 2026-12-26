import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

from make_sheet import make_sheet

REPO_ROOT = Path(__file__).resolve().parents[2]
MODELS_DIR = REPO_ROOT / "assets" / "models"
OUTPUT_DIR = MODELS_DIR / "previews"
RENDER_SCRIPT = Path(__file__).with_name("render_views.py")
DEFAULT_BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"
SKIPPED_FOLDERS = {"previews", "characters"}


def parse_arguments():
    parser = argparse.ArgumentParser(description="Render a labeled preview sheet for each object model.")
    parser.add_argument("names", nargs="*", help="model names without .glb; all models when omitted")
    parser.add_argument("--blender", default=DEFAULT_BLENDER, help="path to the Blender executable")
    return parser.parse_args()


def list_models():
    return sorted(
        model
        for model in MODELS_DIR.glob("*/*.glb")
        if model.parent.name not in SKIPPED_FOLDERS
    )


def select_models(names):
    models = list_models()
    if not names:
        return models
    selected = [model for model in models if model.stem in names]
    missing = set(names) - {model.stem for model in selected}
    if missing:
        sys.exit(f"No model found for: {', '.join(sorted(missing))}")
    return selected


def render_views(blender, model, views_dir):
    command = [
        blender,
        "--background",
        "--python",
        str(RENDER_SCRIPT),
        "--",
        str(model),
        str(views_dir),
        model.stem,
    ]
    subprocess.run(command, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def preview_model(blender, model):
    with tempfile.TemporaryDirectory() as views_dir:
        render_views(blender, model, views_dir)
        make_sheet(views_dir, model.stem, OUTPUT_DIR)
    print(f"{model.stem} -> {OUTPUT_DIR / (model.stem + '.png')}")


def main():
    arguments = parse_arguments()
    for model in select_models(arguments.names):
        preview_model(arguments.blender, model)


if __name__ == "__main__":
    main()
