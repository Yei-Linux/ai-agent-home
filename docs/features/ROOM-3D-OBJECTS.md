# Room 3D — Objects and Artlist Prompts

Source: `assets/design.webp`. Objects only, no characters.

Each object has its type, a short description and the prompt to paste into Artlist.

- **3D model** = generate with Artlist text-to-3D (or image-to-3D from a reference image). Output is a GLB.
- **Image** = generate with Artlist image generation. Used as a texture, not a 3D model.
- **Code** = built in the scene from primitives, no Artlist needed.

Every 3D prompt ends with the same style line, so all objects look like one set.

---

## Color palette

Colors are approximated by eye from `design.webp` (warm, soft, pastel). Treat the hex values as a guide and adjust them if the first generated objects look off.

| Name | Hex | Used for |
|---|---|---|
| Wall cream | `#F1E6D6` | Walls, window frame, speaker |
| Wall shadow | `#D9C7B0` | Shaded wall areas |
| Floor honey | `#D9A56B` | Wooden floor |
| Wood light | `#D4A06A` | Shelves, coffee table, lamp legs |
| Desk off-white | `#F3EBDD` | Desks |
| Chair sage teal | `#6FA597` | Office chairs |
| Chair base gray | `#4A4F52` | Chair base, keyboard, mouse |
| Sofa beige | `#C9B49A` | Sofa |
| Cushion teal | `#5F9E92` | Teal cushion |
| Cushion mustard | `#D9A441` | Mustard cushion |
| Screen dark teal | `#2E5E66` | Monitor and wall display screens |
| Screen accent cyan | `#5CC8C8` | Highlights on screens |
| Lamp shade cream | `#F3DDB5` | Floor lamp shade |
| Warm light | `#FFD89A` | Lamp glow, sunset light |
| Neon glow | `#FFB46B` | "AI" sign glow |
| Sky orange | `#E8905A` | Sunset sky |
| Sky purple | `#8E6A9A` | Upper sky |
| City dark | `#4A3550` | Building silhouettes |
| City lit windows | `#FFC66B` | Lit windows in the skyline |

Overall mood: cream and honey wood as the base, sage teal as the main accent, mustard as a small warm accent, dark teal only on screens.

To keep generated objects on palette, add the color to the prompt in words (for example "sage teal"), since the models follow color names better than hex codes. The names above match the prompts below.

---

## Structure

### Floor
- **Type:** Image (texture)
- **Description:** Honey-colored wooden planks, visible plank lines, matte.
- **Prompt:** `Seamless tileable texture of warm honey-colored wooden floor planks (light golden brown), visible thin plank lines, soft matte finish, stylized toy-like look, top-down view, flat even lighting, no shadows`

### Walls
- **Type:** Code
- **Description:** Two cream walls forming a corner. Built in the scene, no prompt needed.
- **Prompt:** none

### Arched window
- **Type:** 3D model
- **Description:** Large arched window with a cream wooden frame and cross mullions, glass panes.
- **Prompt:** `A large arched window with a thick warm cream-colored wooden frame and cross mullions dividing the glass into panes, light transparent glass, flat back to mount on a wall, toy-like low-poly stylized 3D, soft rounded shapes, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### City skyline backdrop
- **Type:** Image
- **Description:** City silhouette at sunset, seen through the window. Used as a flat picture behind the window.
- **Prompt:** `City skyline at sunset seen from above, orange sky at the horizon fading to soft purple above, dark purple building silhouettes with many small warm yellow lit windows, soft stylized toy-like look, wide horizontal image, no text`

---

## Work area

### Desk
- **Type:** 3D model
- **Description:** Off-white desk with a thick, smoothly curved tabletop (soft rounded edges and corners, wide kidney-like shape) held up by two thick rounded pedestal legs, one at each end.
- **Prompt:** `A creamy off-white office desk with a thick wide curved tabletop, smooth rounded kidney-like outline, softly rounded bullnose edges and rounded corners, supported by two thick rounded pedestal legs, one at the left end and one at the right end, both legs clearly visible, front three-quarter view, toy-like low-poly stylized 3D, soft rounded shapes, matte plastic look, pastel colors, clean simple geometry, single object, isolated on plain background`
- **Tip:** if text-to-3D still gives one leg or sharp edges, crop a desk from `assets/design.webp` and use image-to-3D with that crop instead.

### Office chair
- **Type:** 3D model
- **Description:** Teal-green padded rolling chair with a dark gray five-star base.
- **Prompt:** `A sage teal-green padded office chair with a rounded backrest, a dark charcoal gray five-star base with small casters, toy-like low-poly stylized 3D, soft rounded shapes, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### Curved monitor
- **Type:** 3D model
- **Description:** Curved monitor on a thin stand. The screen should be a plain dark teal surface, since the real content is added later.
- **Prompt:** `A curved computer monitor on a thin light gray stand, thin dark charcoal bezel, plain dark teal blank screen, toy-like low-poly stylized 3D, soft rounded shapes, clean simple geometry, single object, isolated on plain background`

### Keyboard
- **Type:** 3D model
- **Description:** Small dark gray keyboard.
- **Prompt:** `A simple dark charcoal gray computer keyboard with chunky rounded keys, toy-like low-poly stylized 3D, soft rounded shapes, matte plastic look, clean simple geometry, single object, isolated on plain background`

### Mouse
- **Type:** 3D model
- **Description:** Small dark gray computer mouse.
- **Prompt:** `A simple dark charcoal gray computer mouse with a rounded body, toy-like low-poly stylized 3D, soft rounded shapes, matte plastic look, clean simple geometry, single object, isolated on plain background`

### Wall display
- **Type:** 3D model
- **Description:** Large flat display for presentations. Plain dark teal screen, content is added later.
- **Prompt:** `A large wide flat wall-mounted display with a thin dark charcoal frame and a plain dark teal blank screen, toy-like low-poly stylized 3D, soft rounded shapes, clean simple geometry, single object, isolated on plain background`

---

## Lounge area

### Sofa
- **Type:** 3D model
- **Description:** Two-seat beige sofa with rounded edges.
- **Prompt:** `A two-seat sofa in warm sand beige fabric with soft rounded edges and short honey-colored wooden legs, toy-like low-poly stylized 3D, soft rounded shapes, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### Cushion (teal)
- **Type:** 3D model
- **Description:** Small square throw cushion, teal.
- **Prompt:** `A small square throw cushion in sage teal color, soft puffy shape, toy-like low-poly stylized 3D, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### Cushion (mustard)
- **Type:** 3D model
- **Description:** Small square throw cushion, mustard yellow.
- **Prompt:** `A small square throw cushion in mustard yellow color, soft puffy shape, toy-like low-poly stylized 3D, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### Coffee table
- **Type:** 3D model
- **Description:** Low rounded-rectangle table in light wood.
- **Prompt:** `A low rounded-rectangle coffee table in honey-colored light wood with short legs, toy-like low-poly stylized 3D, soft rounded shapes, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### Floor lamp
- **Type:** 3D model
- **Description:** Wooden tripod legs with a cream cylindrical shade.
- **Prompt:** `A floor lamp with three slim honey-colored wooden tripod legs and a warm cream cylindrical lampshade, toy-like low-poly stylized 3D, soft rounded shapes, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

---

## Decor

### Floating shelf
- **Type:** 3D model
- **Description:** One light wood floating shelf. Use three copies on the wall.
- **Prompt:** `A single long floating wall shelf in light honey-colored wood, thin and flat with rounded corners, toy-like low-poly stylized 3D, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

### Neon sign "AI"
- **Type:** 3D model
- **Description:** Wall sign with glowing "AI" letters inside a rounded rectangle frame, warm glow.
- **Prompt:** `A wall-mounted neon sign with the letters "AI" glowing warm white and orange inside a rounded rectangle frame, flat back to mount on a wall, toy-like low-poly stylized 3D, clean simple geometry, single object, isolated on plain background`

### Wall speaker
- **Type:** 3D model
- **Description:** Small round speaker mounted on the wall, cream colored.
- **Prompt:** `A small round wall-mounted speaker in warm cream color with a circular grille, flat back to mount on a wall, toy-like low-poly stylized 3D, soft rounded shapes, matte look, pastel colors, clean simple geometry, single object, isolated on plain background`

---

## Front and real size

Decided from the preview sheets made by `tools/blender/` and confirmed by the project owner on 2026-12-25. They are the values for the manifest of the 3D room.

- **Front in the file** is the side that has to face the room. The scene wants the front of every object to face `+Z`.
- **Turn to face +Z** is the rotation around the vertical axis that does it. A positive turn is counter-clockwise seen from above.
- **Real size** is width × height × depth in meters, seen from the front. One real-world measurement is chosen for each object and the other two follow from the proportions of the model, so a desk that is 1.80 m wide is 0.65 m high.
- The origin of every file is at its center today. The build script moves it to the center of the base.

| Model | Front in the file | Turn to face +Z | Real size (m) | Notes |
|---|---|---|---|---|
| `structure/arched-window.glb` | `+X`, the side of the room | -90° | 1.39 × 1.60 × 0.85 | The outer rail is on the `-X` side, so the depth includes it. It has 1.47 million triangles and weighs 44 MB, so it must be simplified |
| `work-area/desk.glb` | `+Z`, the hollow side where a person sits | 0° | 1.80 × 0.65 × 1.01 | |
| `work-area/office-chair.glb` | `+X`, where the seat opens | -90° | 0.72 × 1.05 × 0.68 | |
| `work-area/cuverd-monitor.glb` | `+X`, the glass | -90° | 0.60 × 0.60 × 0.22 | |
| `work-area/keyboard.glb` | `+X`, the side of the space bar | -90° | 0.44 × 0.08 × 0.26 | |
| `work-area/mouse.glb` | `+X`, the end with the scroll wheel | -90° | 0.07 × 0.05 × 0.11 | |
| `work-area/wall-display.glb` | `+X`, the glass | -90° | 1.20 × 0.77 × 0.54 | The arms are on the `-X` side, against the wall |
| `lounge-area/sofa.glb` | `+X`, where the seat opens | -90° | 1.70 × 0.87 × 0.91 | |
| `lounge-area/cofee-table.glb` | None, it is symmetric | 0° | 1.10 × 0.35 × 0.61 | The long side is the width |
| `lounge-area/mustard.glb` | None, it is symmetric | 0° | 0.45 × 0.36 × 0.45 | A cushion |
| `lounge-area/teal.glb` | None, it is symmetric | 0° | 0.45 × 0.42 × 0.45 | A cushion |
| `lounge-area/floor-lamp.glb` | None, it is almost symmetric | 0° | 0.74 × 1.50 × 0.74 | |
| `decor/floating-shelf.glb` | `+Z`, the side away from its wall bracket | 0° | 0.80 × 0.19 × 0.27 | The bracket is on the `-Z` side |
| `decor/neon-sign.glb` | `+X`, the side that reads "AI" | -90° | 0.60 × 0.49 × 0.13 | |
| `decor/wall-speaker.glb` | `+X`, the grille | -90° | 0.25 × 0.30 × 0.29 | |
| `characters/lego_base_male.glb` and `lego_base_female.glb` | `+Z`, the side with the eyes and the smile | 0° | About 1.07 m high | Their final scale is decided with the common scale between characters and objects |

## Tips

- Generate the object alone on a plain background. Do not ask for a whole room.
- For a more consistent set, generate a reference image first, then use image-to-3D. Text-to-3D alone can vary in style between objects.
- Generate shelf, cushion and keyboard once and reuse the copies.
