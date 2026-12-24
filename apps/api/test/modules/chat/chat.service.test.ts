import type { UIMessageChunk } from "ai";
import { describe, expect, it, vi } from "vitest";

import {
  AgentNotFoundError,
  ConversationBusyError,
  RoomNotFoundError,
} from "../../../src/shared/errors";
import type { Agent } from "../../../src/modules/agents";
import { InMemoryConversationGuard } from "../../../src/modules/chat/chat.guard";
import {
  UnknownModelProviderError,
  type ModelRegistry,
} from "../../../src/modules/chat/chat.models";
import { MAX_OUTPUT_TOKENS, MODEL_UNAVAILABLE } from "../../../src/modules/chat/chat.constants";
import { ChatService } from "../../../src/modules/chat/chat.service";
import { failingModel, gatedModel, registryOf, textModel } from "../../support/mock-models";
import { FakeConversationRepository } from "../../support/fake-conversation-repository";
import { readAll } from "../../support/read-stream";

const USER = "00000000-0000-4000-8000-000000000001";
const ROOM = "11111111-1111-4111-8111-111111111111";
const OTHER_ROOM = "22222222-2222-4222-8222-222222222222";

const writer: Agent = {
  id: "agent-writer",
  name: "Writer",
  role: "Scriptwriter",
  instructions: "You are the scriptwriter.",
  model: { provider: "anthropic", name: "writer-model" },
};
const researcher: Agent = {
  id: "agent-researcher",
  name: "Researcher",
  role: "Topic researcher",
  instructions: "You are the researcher.",
  model: { provider: "anthropic", name: "researcher-model" },
};

function setup(models: ModelRegistry, options: { maxAnswerMs?: number } = {}) {
  const repository = new FakeConversationRepository();
  const guard = new InMemoryConversationGuard();
  const log = { error: vi.fn() };
  const service = new ChatService({
    agents: {
      async getAgent(_userId, roomId, agentId) {
        if (roomId === OTHER_ROOM) {
          throw new RoomNotFoundError();
        }
        const agent = [writer, researcher].find((candidate) => candidate.id === agentId);
        if (!agent) {
          throw new AgentNotFoundError();
        }
        return agent;
      },
    },
    conversations: repository,
    models,
    guard,
    maxAnswerMs: options.maxAnswerMs,
    generateId: (() => {
      let next = 0;
      return () => `id-${(next += 1)}`;
    })(),
  });
  const send = (agent: Agent, text = "Hello") =>
    service.sendMessage(USER, ROOM, agent.id, text, { log });
  return { service, repository, guard, log, send };
}

const textOf = (chunks: UIMessageChunk[]) =>
  chunks.flatMap((chunk) => (chunk.type === "text-delta" ? [chunk.delta] : [])).join("");

describe("chat service: sending a message", () => {
  it("saves the user message before the answer starts", async () => {
    const { send, repository } = setup(registryOf(textModel(["Hi"])));

    const stream = await send(writer, "Hello");

    expect(repository.allMessages().map((m) => [m.role, m.parts])).toEqual([
      ["user", [{ type: "text", text: "Hello" }]],
    ]);
    await readAll(stream);
  });

  it("streams the answer in more than one part", async () => {
    const { send } = setup(registryOf(textModel(["One ", "two ", "three"])));

    const chunks = await readAll(await send(writer));

    expect(chunks.filter((chunk) => chunk.type === "text-delta").length).toBeGreaterThan(1);
    expect(textOf(chunks)).toBe("One two three");
  });

  it("saves the finished answer with the id the client received", async () => {
    const { send, repository } = setup(registryOf(textModel(["One ", "two"])));

    const chunks = await readAll(await send(writer));

    const start = chunks.find((chunk) => chunk.type === "start");
    await vi.waitFor(() => expect(repository.allMessages()).toHaveLength(2));
    const [, answer] = repository.allMessages();
    expect(answer).toMatchObject({ role: "assistant", parts: [{ type: "text", text: "One two" }] });
    expect(start).toMatchObject({ messageId: answer!.id });
  });

  it("calls the model with the agent's instructions, its model and the output cap", async () => {
    const model = textModel(["ok"]);
    const registry = registryOf(model);
    const { send } = setup(registry);

    await readAll(await send(writer));

    expect(registry.requested).toEqual([writer.model]);
    const call = model.doStreamCalls[0]!;
    expect(call.prompt[0]).toMatchObject({ role: "system", content: writer.instructions });
    expect(call.maxOutputTokens).toBe(MAX_OUTPUT_TOKENS);
  });

  it("sends only the messages of that agent's conversation, in order", async () => {
    const model = textModel(["ok"]);
    const { send } = setup(registryOf(model));
    await readAll(await send(researcher, "message for the researcher"));

    await vi.waitFor(() => expect(model.doStreamCalls).toHaveLength(1));
    await readAll(await send(writer, "first for the writer"));
    await vi.waitFor(() => expect(model.doStreamCalls).toHaveLength(2));
    await readAll(await send(writer, "second for the writer"));

    const lastPrompt = JSON.stringify(model.doStreamCalls[2]!.prompt);
    expect(lastPrompt).not.toContain("message for the researcher");
    expect(lastPrompt.indexOf("first for the writer")).toBeLessThan(
      lastPrompt.indexOf("second for the writer"),
    );
  });
});

describe("chat service: leaving and failing", () => {
  it("saves the whole answer when the client disconnects after the first part", async () => {
    const { send, repository } = setup(registryOf(textModel(["One ", "two ", "three"])));
    const stream = await send(writer);

    const reader = stream.getReader();
    await reader.read();
    await reader.cancel();

    await vi.waitFor(() => expect(repository.allMessages()).toHaveLength(2));
    expect(repository.allMessages()[1]!.parts).toEqual([{ type: "text", text: "One two three" }]);
  });

  it("reports a provider failure as MODEL_UNAVAILABLE and saves no answer", async () => {
    const secretDetail = "internal detail: key sk-test-1234 rejected";
    const { send, repository, log } = setup(registryOf(failingModel(new Error(secretDetail))));

    const chunks = await readAll(await send(writer));

    expect(chunks).toContainEqual({ type: "error", errorText: MODEL_UNAVAILABLE });
    expect(JSON.stringify(chunks)).not.toContain("sk-test-1234");
    expect(repository.allMessages().map((m) => m.role)).toEqual(["user"]);
    expect(log.error).toHaveBeenCalledWith({ errorName: "Error" }, expect.any(String));
  });

  it("frees the conversation after a failure", async () => {
    const { send, guard } = setup(registryOf(failingModel(new Error("fail"))));
    const acquire = vi.spyOn(guard, "release");

    await readAll(await send(writer));

    await vi.waitFor(() => expect(acquire).toHaveBeenCalledTimes(1));
    await readAll(await send(writer));
  });

  it("raises a clear error for an unknown provider and saves nothing", async () => {
    const { send, repository } = setup({
      getModel: ({ provider }) => {
        throw new UnknownModelProviderError(provider);
      },
    });

    await expect(send(writer)).rejects.toBeInstanceOf(UnknownModelProviderError);
    expect(repository.allMessages()).toEqual([]);
  });
});

describe("chat service: the time limit", () => {
  it("frees the conversation and saves no answer when the model never finishes", async () => {
    const { model } = gatedModel(["a partial answer"]);
    const { send, repository, guard } = setup(registryOf(model), { maxAnswerMs: 30 });
    const release = vi.spyOn(guard, "release");

    const chunks = await readAll(await send(writer, "Hello"));

    await vi.waitFor(() => expect(release).toHaveBeenCalledTimes(1));
    expect(repository.allMessages().map((message) => message.role)).toEqual(["user"]);
    expect(chunks.at(-1)).toMatchObject({ type: "abort" });
    expect(chunks.some((chunk) => chunk.type === "error")).toBe(false);
    expect(chunks.some((chunk) => chunk.type === "finish")).toBe(false);
    await expect(send(writer, "again")).resolves.toBeDefined();
  });
});

describe("chat service: one answer at a time", () => {
  it("rejects a second message for the same conversation and does not save it", async () => {
    const { model, open } = gatedModel(["a", "b"]);
    const { send, repository } = setup(registryOf(model));
    const first = await send(writer, "first");

    await expect(send(writer, "second")).rejects.toBeInstanceOf(ConversationBusyError);

    expect(JSON.stringify(repository.allMessages())).not.toContain("second");
    open();
    await readAll(first);
  });

  it("does not block another agent", async () => {
    const { model, open } = gatedModel(["a", "b"]);
    const { send } = setup(registryOf(model));
    const first = await send(writer);

    const other = await send(researcher);

    open();
    await readAll(first);
    await readAll(other);
  });

  it("accepts a new message once the answer is saved", async () => {
    const { send, repository } = setup(registryOf(textModel(["done"])));
    await readAll(await send(writer, "first"));
    await vi.waitFor(() => expect(repository.allMessages()).toHaveLength(2));

    await expect(send(writer, "second")).resolves.toBeDefined();
  });
});

describe("chat service: access", () => {
  it("refuses a Room of another owner and an agent that is not in the Room before saving", async () => {
    const { service, repository, log } = setup(registryOf(textModel(["x"])));

    await expect(
      service.sendMessage(USER, OTHER_ROOM, writer.id, "hi", { log }),
    ).rejects.toBeInstanceOf(RoomNotFoundError);
    await expect(service.sendMessage(USER, ROOM, "nobody", "hi", { log })).rejects.toBeInstanceOf(
      AgentNotFoundError,
    );
    await expect(service.listMessages(USER, OTHER_ROOM, writer.id)).rejects.toBeInstanceOf(
      RoomNotFoundError,
    );
    expect(repository.allMessages()).toEqual([]);
  });

  it("returns an empty conversation before any message and keeps agents apart", async () => {
    const { service, send } = setup(registryOf(textModel(["x"])));
    await readAll(await send(researcher, "to the researcher"));

    expect(await service.listMessages(USER, ROOM, writer.id)).toEqual([]);
    expect((await service.listMessages(USER, ROOM, researcher.id))[0]!.role).toBe("user");
  });
});
