import type { ConversationRepository } from "../../src/modules/chat/chat.repository";
import type { NewMessage, StoredMessage } from "../../src/modules/chat/chat.types";

export class FakeConversationRepository implements ConversationRepository {
  private readonly conversations = new Map<string, string>();
  private readonly stored = new Map<string, StoredMessage[]>();

  async findOrCreateConversation(
    _roomId: string,
    agentId: string,
    ownerId: string,
  ): Promise<{ id: string }> {
    const key = `${agentId}:${ownerId}`;
    if (!this.conversations.has(key)) {
      this.conversations.set(key, `conversation-${this.conversations.size + 1}`);
    }
    return { id: this.conversations.get(key) ?? key };
  }

  async listMessages(conversationId: string): Promise<StoredMessage[]> {
    return [...(this.stored.get(conversationId) ?? [])];
  }

  async appendMessage(conversationId: string, message: NewMessage): Promise<StoredMessage> {
    const saved: StoredMessage = { ...message, createdAt: new Date(0) };
    this.stored.set(conversationId, [...(this.stored.get(conversationId) ?? []), saved]);
    return saved;
  }

  allMessages(): StoredMessage[] {
    return [...this.stored.values()].flat();
  }
}
