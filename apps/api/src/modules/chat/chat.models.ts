import { createAnthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";

import type { Secret } from "../../shared/secret";
import { ANTHROPIC_PROVIDER } from "./chat.constants";
import { unknownProviderMessage } from "./chat.helpers";

export interface ModelSpec {
  provider: string;
  name: string;
}

export interface ModelRegistry {
  getModel(spec: ModelSpec): LanguageModel;
}

export class UnknownModelProviderError extends Error {
  constructor(provider: string) {
    super(unknownProviderMessage(provider));
    this.name = "UnknownModelProviderError";
  }
}

export interface AnthropicModelRegistryOptions {
  fetch?: typeof globalThis.fetch;
}

export class AnthropicModelRegistry implements ModelRegistry {
  private readonly anthropic: ReturnType<typeof createAnthropic>;

  constructor(apiKey: Secret, options: AnthropicModelRegistryOptions = {}) {
    this.anthropic = createAnthropic({ apiKey: apiKey.reveal(), fetch: options.fetch });
  }

  getModel({ provider, name }: ModelSpec): LanguageModel {
    if (provider !== ANTHROPIC_PROVIDER) {
      throw new UnknownModelProviderError(provider);
    }
    return this.anthropic(name);
  }
}
