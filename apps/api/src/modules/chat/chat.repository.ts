import { and, asc, eq } from "drizzle-orm";

import type { Database } from "../../db/client";
import { conversations, messages } from "../../db/schema";
import { requireRow } from "../../shared/require-row";
import { toStoredMessage } from "./chat.helpers";
import type { NewMessage, StoredMessage } from "./chat.types";

export interface ConversationRepository {
  findOrCreateConversation(
    roomId: string,
    agentId: string,
    ownerId: string,
  ): Promise<{ id: string }>;
  listMessages(conversationId: string): Promise<StoredMessage[]>;
  appendMessage(conversationId: string, message: NewMessage): Promise<StoredMessage>;
}

export class PostgresConversationRepository implements ConversationRepository {
  constructor(private readonly db: Database) {}

  async findOrCreateConversation(
    roomId: string,
    agentId: string,
    ownerId: string,
  ): Promise<{ id: string }> {
    await this.db
      .insert(conversations)
      .values({ roomId, agentId, ownerId })
      .onConflictDoNothing({ target: [conversations.agentId, conversations.ownerId] });
    const rows = await this.db
      .select({ id: conversations.id })
      .from(conversations)
      .where(and(eq(conversations.agentId, agentId), eq(conversations.ownerId, ownerId)))
      .limit(1);
    return requireRow(rows);
  }

  async listMessages(conversationId: string): Promise<StoredMessage[]> {
    const rows = await this.db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.seq));
    return rows.map(toStoredMessage);
  }

  async appendMessage(conversationId: string, message: NewMessage): Promise<StoredMessage> {
    const rows = await this.db
      .insert(messages)
      .values({ conversationId, id: message.id, role: message.role, parts: message.parts })
      .returning();
    return toStoredMessage(requireRow(rows));
  }
}
