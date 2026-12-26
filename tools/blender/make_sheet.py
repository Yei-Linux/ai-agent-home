from pathlib import Path

from PIL import Image, ImageDraw

TILE_SIZE = 420
HEADER_HEIGHT = 54
LABEL_TOP = 24
LABEL_HEIGHT = 26
LABEL_WIDTH = 300
LABEL_PADDING = 8
VIEWS = (
    ("pZ", "sees the +Z face"),
    ("pX", "sees the +X face"),
    ("mZ", "sees the -Z face"),
    ("mX", "sees the -X face"),
    ("top", "from above: bottom=+Z, right=+X"),
)


def draw_title(draw, name):
    draw.text(
        (LABEL_PADDING, 6),
        f"{name}  (each label says which side of the model the camera sees)",
        fill="black",
    )


def draw_label(draw, left, text):
    draw.rectangle(
        (left, LABEL_TOP, left + LABEL_WIDTH, LABEL_TOP + LABEL_HEIGHT),
        fill=(30, 30, 30),
    )
    draw.text((left + LABEL_PADDING, LABEL_TOP + 6), text, fill="white")


def paste_view(sheet, draw, views_dir, name, position, view):
    suffix, label = view
    left = position * TILE_SIZE
    image = Image.open(views_dir / f"{name}_{suffix}.png").convert("RGB")
    sheet.paste(image, (left, HEADER_HEIGHT))
    draw_label(draw, left, label)


def make_sheet(views_dir, name, output_dir):
    views_dir = Path(views_dir)
    output_dir = Path(output_dir)
    sheet = Image.new("RGB", (TILE_SIZE * len(VIEWS), TILE_SIZE + HEADER_HEIGHT), "white")
    draw = ImageDraw.Draw(sheet)
    draw_title(draw, name)
    for position, view in enumerate(VIEWS):
        paste_view(sheet, draw, views_dir, name, position, view)
    output_dir.mkdir(parents=True, exist_ok=True)
    sheet.save(output_dir / f"{name}.png")
