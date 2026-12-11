# Example scene

Read this before writing scene code. It shows the shape, not the final code: adapt it to the stack and the decisions in the change's `design.md`. None of the 3D libraries is installed yet, so the first change that adds a scene must add `three`, `@react-three/fiber` (v9 for React 19), `@react-three/drei` and `@types/three`, and record the choice in its design.

Imports use the `@/` alias, which is not configured yet (see the Next.js skill).

## Files

```
features/room-scene/
├── index.ts
├── room-scene.lazy.tsx
├── room-scene.tsx
├── room.tsx
├── layout/resolve-layout.ts
├── assets/use-asset.ts
└── characters/
    ├── animation-state.ts
    ├── animation-state.test.ts
    ├── appearance.ts
    └── character.tsx
```

## room-scene.lazy.tsx

The Canvas only runs in the browser. This wrapper loads it without server rendering.

```tsx
"use client";

import dynamic from "next/dynamic";

export const RoomScene = dynamic(() => import("./room-scene").then((module) => module.RoomScene), {
  ssr: false,
  loading: () => <p role="status">Loading room...</p>,
});
```

## room-scene.tsx

```tsx
"use client";

import { Environment } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";

import type { RoomLayout } from "./layout/types";
import { Room } from "./room";

export interface RoomSceneProps {
  layout: RoomLayout;
  agents: AgentView[];
}

export function RoomScene({ layout, agents }: RoomSceneProps) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [7, 6, 7], fov: 30 }}>
      <Environment preset="apartment" />
      <Suspense fallback={null}>
        <Room layout={layout} agents={agents} />
      </Suspense>
    </Canvas>
  );
}
```

The scene receives the layout and the agents as props. It fetches nothing. A fallback outside the `Canvas` handles missing WebGL.

## layout/resolve-layout.ts

Pure logic, tested without WebGL. It turns a layout and the agents into what to render.

```ts
export interface RenderedCharacter {
  agentId: string;
  position: Vec3;
  yawDegrees: number;
  posture: "seated" | "standing";
}

export function resolveCharacters(layout: RoomLayout, agents: AgentView[]): RenderedCharacter[] {
  return agents.flatMap((agent) => {
    const slot = layout.slots.find((candidate) => candidate.id === agent.slotId);
    if (!slot) {
      return [];
    }
    return [
      {
        agentId: agent.id,
        position: slot.placement.position,
        yawDegrees: slot.placement.yawDegrees,
        posture: slot.kind === "agent_standing" ? ("standing" as const) : ("seated" as const),
      },
    ];
  });
}
```

## characters/animation-state.ts

A pure function that chooses the clip. It is where the agent's state meets the animation.

```ts
export type AgentStatus = "idle" | "working" | "talking" | "presenting";
export type Posture = "seated" | "standing";

const clips = {
  seated: { idle: "sit_idle", working: "sit_typing", talking: "talk", presenting: "talk" },
  standing: { idle: "stand_idle", working: "stand_idle", talking: "talk", presenting: "stand_present" },
} as const satisfies Record<Posture, Record<AgentStatus, string>>;

export function clipFor(posture: Posture, status: AgentStatus): string {
  return clips[posture][status];
}
```

```ts
// animation-state.test.ts
import { describe, expect, it } from "vitest";

import { clipFor } from "./animation-state";

describe("clipFor", () => {
  it("types at the desk when a seated agent is working", () => {
    expect(clipFor("seated", "working")).toBe("sit_typing");
  });

  it("points at the display when a standing agent is presenting", () => {
    expect(clipFor("standing", "presenting")).toBe("stand_present");
  });
});
```

## characters/appearance.ts

Each agent gets its own materials, so tinting one does not change another.

```ts
import { Color, Mesh, MeshStandardMaterial, type Object3D } from "three";

export interface Appearance {
  shirtColor: string;
  hairVisible: boolean;
}

export function applyAppearance(model: Object3D, appearance: Appearance): void {
  model.traverse((node) => {
    if (!(node instanceof Mesh)) {
      return;
    }
    // Clone once so this agent owns its material.
    const material = (node.material as MeshStandardMaterial).clone();
    if (material.name === "Lego_Torso") {
      material.color = new Color(appearance.shirtColor);
    }
    node.material = material;
    if (node.name.startsWith("Lego_Hair")) {
      node.visible = appearance.hairVisible;
    }
  });
}
```

## characters/character.tsx

```tsx
import { useAnimations, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";

import { applyAppearance, type Appearance } from "./appearance";
import { clipFor, type AgentStatus, type Posture } from "./animation-state";

interface CharacterProps {
  url: string;
  posture: Posture;
  status: AgentStatus;
  appearance: Appearance;
}

export function Character({ url, posture, status, appearance }: CharacterProps) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(url);

  // Each agent gets its own clone, so skeleton and animation state are not shared.
  const model = useMemo(() => {
    const copy = clone(scene);
    applyAppearance(copy, appearance);
    return copy;
  }, [scene, appearance]);

  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    const action = actions[clipFor(posture, status)];
    action?.reset().fadeIn(0.25).play();
    return () => {
      action?.fadeOut(0.25);
    };
  }, [actions, posture, status]);

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}
```

React re-renders only when `status` changes. The frame loop is untouched: the animation mixer runs inside the library.

## room.tsx

The room maps data to components. It has no positions of its own.

```tsx
import { Character } from "./characters/character";
import { resolveCharacters } from "./layout/resolve-layout";

export function Room({ layout, agents }: RoomSceneProps) {
  const characters = resolveCharacters(layout, agents);

  return (
    <>
      {layout.items.map((item) => (
        <Furniture key={item.id} item={item} />
      ))}
      {characters.map((character) => (
        <group
          key={character.agentId}
          position={character.position}
          rotation-y={(character.yawDegrees * Math.PI) / 180}
        >
          <Character
            url={characterUrl}
            posture={character.posture}
            status={statusOf(agents, character.agentId)}
            appearance={appearanceOf(agents, character.agentId)}
          />
        </group>
      ))}
    </>
  );
}
```

`Furniture`, `characterUrl`, `statusOf` and `appearanceOf` are small pieces the real change would write.

## What to copy from this example

- A client wrapper with server rendering off, and a scene that fetches nothing.
- The room built from layout data, with pure functions for resolving it and choosing clips, both tested without WebGL.
- A clone and its own materials for every character, and animation driven by the agent's status.
- No `setState` and no allocation in the frame loop.
