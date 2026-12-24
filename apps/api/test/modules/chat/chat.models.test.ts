import { generateText } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Secret } from "../../../src/shared/secret";
import {
  AnthropicModelRegistry,
  UnknownModelProviderError,
} from "../../../src/modules/chat/chat.models";

const KEY_FROM_SECRET = "fake-key-from-the-secret";
const KEY_FROM_ENVIRONMENT = "fake-key-from-the-environment";

describe("the Anthropic model registry", () => {
  const original = process.env.ANTHROPIC_API_KEY;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.ANTHROPIC_API_KEY;
    } else {
      process.env.ANTHROPIC_API_KEY = original;
    }
  });

  it("sends only the key of the Secret it was given, whatever the environment holds", async () => {
    process.env.ANTHROPIC_API_KEY = KEY_FROM_ENVIRONMENT;
    const seenKeys: (string | null)[] = [];
    const fetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      seenKeys.push(new Headers(init?.headers).get("x-api-key"));
      return new Response(
        JSON.stringify({ error: { type: "authentication_error", message: "no" } }),
        {
          status: 401,
          headers: { "content-type": "application/json" },
        },
      );
    });
    const registry = new AnthropicModelRegistry(new Secret(KEY_FROM_SECRET), {
      fetch: fetch as unknown as typeof globalThis.fetch,
    });
    const model = registry.getModel({ provider: "anthropic", name: "some-model" });

    await expect(generateText({ model, prompt: "hi", maxRetries: 0 })).rejects.toThrow();

    expect(seenKeys).toEqual([KEY_FROM_SECRET]);
    expect(JSON.stringify(seenKeys)).not.toContain(KEY_FROM_ENVIRONMENT);
  });

  it("builds the model that was asked for", () => {
    const registry = new AnthropicModelRegistry(new Secret(KEY_FROM_SECRET));

    const model = registry.getModel({ provider: "anthropic", name: "claude-sonnet-5-5" });

    expect(model).toMatchObject({ modelId: "claude-sonnet-5-5" });
  });

  it("raises a clear error for a provider it does not know", () => {
    const registry = new AnthropicModelRegistry(new Secret(KEY_FROM_SECRET));

    expect(() => registry.getModel({ provider: "openai", name: "gpt" })).toThrow(
      UnknownModelProviderError,
    );
    expect(() => registry.getModel({ provider: "openai", name: "gpt" })).toThrow(
      /Unknown model provider "openai"/,
    );
  });
});
