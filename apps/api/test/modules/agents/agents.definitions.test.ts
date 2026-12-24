import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  DefinitionError,
  loadRoomDefinition,
} from "../../../src/modules/agents/agents.definitions";

const YOUTUBE_ROOM = fileURLToPath(new URL("../../../agents/youtube-room", import.meta.url));

describe("the definitions of the YouTube Room", () => {
  it("define one Room with the three agents in order", async () => {
    const room = await loadRoomDefinition(YOUTUBE_ROOM);

    expect(room.key).toBe("youtube-room");
    expect(room.agents.map((agent) => agent.role)).toEqual([
      "Topic researcher",
      "Scriptwriter",
      "Media planner",
    ]);
    expect(room.agents.map((agent) => agent.position)).toEqual([1, 2, 3]);
  });

  it("use claude-sonnet-5-5 on the anthropic provider for every agent", async () => {
    const room = await loadRoomDefinition(YOUTUBE_ROOM);

    for (const agent of room.agents) {
      expect(agent.model).toEqual({ provider: "anthropic", name: "claude-sonnet-5-5" });
    }
  });

  it("make the scriptwriter require the Script structure", async () => {
    const room = await loadRoomDefinition(YOUTUBE_ROOM);
    const { instructions } = room.agents.find((agent) => agent.key === "scriptwriter")!;

    for (const name of [
      "topic",
      "segments",
      "start",
      "end",
      "text",
      "mediaKind",
      "image",
      "video",
    ]) {
      expect(instructions).toContain(name);
    }
  });

  it("make the media planner require the MediaPlan structure", async () => {
    const room = await loadRoomDefinition(YOUTUBE_ROOM);
    const { instructions } = room.agents.find((agent) => agent.key === "media-planner")!;

    for (const name of ["items", "segment", "prompt"]) {
      expect(instructions).toContain(name);
    }
  });
});

describe("the definition loader", () => {
  let folder: string;

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "definitions-test-"));
    await cp(YOUTUBE_ROOM, folder, { recursive: true });
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  const writeAgent = (key: string, overrides: Record<string, unknown> = {}) =>
    writeFile(
      join(folder, `${key}.json`),
      JSON.stringify({
        key,
        position: 4,
        name: "Fourth",
        role: "Reviewer",
        model: { provider: "anthropic", name: "claude-sonnet-5-5" },
        ...overrides,
      }),
    );

  it("loads a fourth agent from two new files with no code change", async () => {
    await writeAgent("reviewer");
    await writeFile(join(folder, "reviewer.md"), "You review scripts.");

    const room = await loadRoomDefinition(folder);

    expect(room.agents.map((agent) => agent.key)).toEqual([
      "topic-researcher",
      "scriptwriter",
      "media-planner",
      "reviewer",
    ]);
  });

  it("rejects a provider that is not supported, naming the file and the field", async () => {
    await writeAgent("reviewer", { model: { provider: "openai", name: "gpt" } });
    await writeFile(join(folder, "reviewer.md"), "x");

    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.json: model\.provider/);
  });

  it("rejects a file that is not valid JSON", async () => {
    await writeFile(join(folder, "reviewer.json"), "{not json");

    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.json: .*not valid JSON/);
  });

  it("rejects a missing field and an unknown field", async () => {
    await writeAgent("reviewer", { role: undefined });
    await writeFile(join(folder, "reviewer.md"), "x");
    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.json: role/);

    await writeAgent("reviewer", { surprise: true });
    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.json: /);
  });

  it("rejects an agent without an instructions file", async () => {
    await writeAgent("reviewer");

    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.md: cannot read/);
  });

  it("rejects empty instructions", async () => {
    await writeAgent("reviewer");
    await writeFile(join(folder, "reviewer.md"), "  \n");

    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.md: .*empty/);
  });

  it("rejects a key that does not match the file name", async () => {
    await writeAgent("reviewer", { key: "other" });
    await writeFile(join(folder, "reviewer.md"), "x");

    await expect(loadRoomDefinition(folder)).rejects.toThrow(/reviewer\.json: key "other"/);
  });

  it("rejects two agents in the same position", async () => {
    await writeAgent("reviewer", { position: 1 });
    await writeFile(join(folder, "reviewer.md"), "x");

    await expect(loadRoomDefinition(folder)).rejects.toThrow(/share the position "1"/);
  });

  it("rejects a folder without room.json and a folder that does not exist", async () => {
    await rm(join(folder, "room.json"));
    await expect(loadRoomDefinition(folder)).rejects.toBeInstanceOf(DefinitionError);
    await expect(loadRoomDefinition(join(folder, "missing"))).rejects.toBeInstanceOf(
      DefinitionError,
    );
  });
});
