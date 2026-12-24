import { randomUUID } from "node:crypto";

import { convertToModelMessages, streamText, toUIMessageStream, type LanguageModel } from "ai";

import { ConversationBusyError } from "../../shared/errors";
import type { Agent } from "../agents";
import {
  MAX_ANSWER_MS,
  MAX_OUTPUT_TOKENS,
  MODEL_CALL_FAILED_LOG,
  MODEL_UNAVAILABLE,
  SAVE_ANSWER_FAILED_LOG,
} from "./chat.constants";
import type { ConversationGuard } from "./chat.guard";
import {
  finishEvenIfClientLeaves,
  isSavableAnswer,
  onceOnly,
  textMessage,
  toLogFields,
  toModelInput,
} from "./chat.helpers";
import type { ModelRegistry } from "./chat.models";
import type { ConversationRepository } from "./chat.repository";
import type { AnswerStream, ChatLogger, StoredMessage } from "./chat.types";

export interface AgentAccess {
  getAgent(userId: string, roomId: string, agentId: string): Promise<Agent>;
}

export interface ChatServiceDependencies {
  agents: AgentAccess;
  conversations: ConversationRepository;
  models: ModelRegistry;
  guard: ConversationGuard;
  generateId?: () => string;
  maxAnswerMs?: number;
}

interface Turn {
  conversationId: string;
  release: () => void;
  log: ChatLogger;
}

interface AnswerRequest extends Turn {
  agent: Agent;
  model: LanguageModel;
}

interface AnswerToSave extends Turn {
  assistantMessageId: string;
  text: string;
  finishReason: string;
}

export class ChatService {
  private readonly agents: AgentAccess;
  private readonly conversations: ConversationRepository;
  private readonly models: ModelRegistry;
  private readonly guard: ConversationGuard;
  private readonly generateId: () => string;
  private readonly maxAnswerMs: number;

  constructor(dependencies: ChatServiceDependencies) {
    this.agents = dependencies.agents;
    this.conversations = dependencies.conversations;
    this.models = dependencies.models;
    this.guard = dependencies.guard;
    this.generateId = dependencies.generateId ?? randomUUID;
    this.maxAnswerMs = dependencies.maxAnswerMs ?? MAX_ANSWER_MS;
  }

  async listMessages(userId: string, roomId: string, agentId: string): Promise<StoredMessage[]> {
    await this.agents.getAgent(userId, roomId, agentId);
    const conversation = await this.conversations.findOrCreateConversation(roomId, agentId, userId);
    return this.conversations.listMessages(conversation.id);
  }

  async sendMessage(
    userId: string,
    roomId: string,
    agentId: string,
    text: string,
    { log }: { log: ChatLogger },
  ): Promise<AnswerStream> {
    const agent = await this.agents.getAgent(userId, roomId, agentId);
    const model = this.models.getModel(agent.model);
    const conversation = await this.conversations.findOrCreateConversation(roomId, agentId, userId);
    const release = this.takeConversation(conversation.id);

    try {
      await this.saveUserMessage(conversation.id, text);
      return await this.streamAnswer({
        agent,
        model,
        conversationId: conversation.id,
        release,
        log,
      });
    } catch (error) {
      release();
      throw error;
    }
  }

  private takeConversation(conversationId: string): () => void {
    if (!this.guard.tryAcquire(conversationId)) {
      throw new ConversationBusyError();
    }
    return onceOnly(() => this.guard.release(conversationId));
  }

  private async saveUserMessage(conversationId: string, text: string): Promise<void> {
    await this.conversations.appendMessage(
      conversationId,
      textMessage(this.generateId(), "user", text),
    );
  }

  private async streamAnswer(request: AnswerRequest): Promise<AnswerStream> {
    const { agent, model, ...turn } = request;
    const history = await this.conversations.listMessages(turn.conversationId);
    const assistantMessageId = this.generateId();

    const result = streamText({
      model,
      instructions: agent.instructions,
      messages: await convertToModelMessages(toModelInput(history)),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      abortSignal: AbortSignal.timeout(this.maxAnswerMs),
      onEnd: ({ text, finishReason }) =>
        this.saveAnswer({ ...turn, assistantMessageId, text, finishReason }),
      onError: ({ error }) => this.logModelFailure(error, turn),
      onAbort: turn.release,
    });
    finishEvenIfClientLeaves(result);

    return toUIMessageStream({
      stream: result.stream,
      generateMessageId: () => assistantMessageId,
      onError: () => MODEL_UNAVAILABLE,
    });
  }

  private async saveAnswer(answer: AnswerToSave): Promise<void> {
    const { conversationId, assistantMessageId, text, release, log } = answer;
    try {
      if (isSavableAnswer(answer)) {
        await this.conversations.appendMessage(
          conversationId,
          textMessage(assistantMessageId, "assistant", text),
        );
      }
    } catch (error) {
      log.error(toLogFields(error), SAVE_ANSWER_FAILED_LOG);
    } finally {
      release();
    }
  }

  private logModelFailure(error: unknown, { release, log }: Turn): void {
    log.error(toLogFields(error), MODEL_CALL_FAILED_LOG);
    release();
  }
}
