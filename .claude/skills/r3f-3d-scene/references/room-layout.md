# Room layout

Read this when placing or moving objects. The room is data: a layout says what goes where, and the scene renders it.

## Coordinates

- Units are meters. `+Y` is up. The floor is at `y = 0`.
- The origin is the center of the floor.
- The two visible walls are on the negative `x` side (left) and the negative `z` side (back). The camera looks from positive `x` and positive `z`.
- Positions are `[x, y, z]`. Rotation is `yawDegrees` around `Y`. An object with yaw `0` faces `+Z`.
- Models are prepared so their origin is at the base center and their front faces `+Z` (see the `3d-asset-pipeline` skill). A placement therefore only needs a position and a yaw.

## Shape

The shape is illustrative. Adapt it to the change's design.

```ts
type Vec3 = [x: number, y: number, z: number];

interface Placement {
  position: Vec3;
  yawDegrees: number;
}

// A single object placed in the room.
interface LayoutItem {
  id: string;
  asset: string; // a key in the asset manifest
  placement: Placement;
}

// A group placed as one unit, so adding a workstation is one entry.
interface Workstation {
  id: string;
  placement: Placement;
  agentSlotId: string; // where the agent sits
}

interface RoomLayout {
  size: { width: number; depth: number; height: number };
  items: LayoutItem[];
  workstations: Workstation[];
  slots: Slot[];
}
```

## Slots

A slot is a place where an agent can be, with an anchor to align to.

| Kind | Used for | Notes |
|---|---|---|
| `agent_seat` | A desk and chair | One agent. Aligns to the `anchor_seat` node of the chair |
| `agent_standing` | In front of the wall display | The presenting position |
| `lounge_seat` | The sofa | A waiting or idle position |
| `surface` | Shelves, the coffee table, a desk | Small props |
| `wall_mount` | Window, sign, speaker, wall display | Fixed to a wall |
| `floor_free` | A lamp or extra furniture | A free floor position |

```ts
interface Slot {
  id: string;
  kind: "agent_seat" | "agent_standing" | "lounge_seat" | "surface" | "wall_mount" | "floor_free";
  placement: Placement;
}
```

## A workstation is a group

A workstation is defined once, with the offsets of its parts relative to its own placement:

```ts
const workstationParts = [
  { asset: "furniture.desk", offset: [0, 0, 0] },
  { asset: "furniture.chair", offset: [0, 0, 0.7] },
  { asset: "furniture.monitor", offset: [0, 0.75, -0.1] },
  { asset: "furniture.keyboard", offset: [0, 0.75, 0.15] },
  { asset: "furniture.mouse", offset: [0.3, 0.75, 0.15] },
] as const;
```

The numbers above are placeholders. Set them once the models are normalized and look right in the scene.

## Example: the office from `design.webp`

```ts
export const officeLayout: RoomLayout = {
  size: { width: 8, depth: 6, height: 3 },
  workstations: [
    { id: "ws-1", placement: { position: [-2, 0, 0], yawDegrees: 180 }, agentSlotId: "seat-1" },
    { id: "ws-2", placement: { position: [0, 0, -1], yawDegrees: 180 }, agentSlotId: "seat-2" },
    { id: "ws-3", placement: { position: [2.5, 0, 0.5], yawDegrees: 180 }, agentSlotId: "seat-3" },
  ],
  items: [
    { id: "sofa", asset: "furniture.sofa", placement: { position: [0.5, 0, -2.5], yawDegrees: 0 } },
    { id: "table", asset: "furniture.coffee-table", placement: { position: [0.5, 0, -1.7], yawDegrees: 0 } },
    { id: "lamp", asset: "furniture.floor-lamp", placement: { position: [-0.8, 0, -2.8], yawDegrees: 0 } },
    { id: "wall-display", asset: "work.wall-display", placement: { position: [3, 1.5, -2.95], yawDegrees: 0 } },
    { id: "window", asset: "structure.arched-window", placement: { position: [-3.95, 1.2, -1], yawDegrees: 90 } },
  ],
  slots: [
    { id: "seat-1", kind: "agent_seat", placement: { position: [-2, 0, 0.7], yawDegrees: 0 } },
    { id: "seat-2", kind: "agent_seat", placement: { position: [0, 0, -0.3], yawDegrees: 0 } },
    { id: "seat-3", kind: "agent_seat", placement: { position: [2.5, 0, 1.2], yawDegrees: 0 } },
    { id: "present-1", kind: "agent_standing", placement: { position: [2.5, 0, -2.2], yawDegrees: 0 } },
  ],
};
```

The positions are a rough sketch of the reference image, not final values. Adjust them while looking at the scene.

## Rules

- Validate a layout before rendering it: every `asset` exists in the manifest, every `agentSlotId` points to a slot, ids are unique, and every item is inside the room.
- A pure function resolves the layout and the agents into the list of things to render. Test it without WebGL.
- Keep layouts as data files, not as component code. A different room is a different layout.
- Assigning an agent to a slot is state. Placing furniture is layout. Do not mix them.
