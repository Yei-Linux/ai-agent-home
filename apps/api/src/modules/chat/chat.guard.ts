export interface ConversationGuard {
  tryAcquire(conversationId: string): boolean;
  release(conversationId: string): void;
}

export class InMemoryConversationGuard implements ConversationGuard {
  private readonly taken = new Set<string>();

  tryAcquire(conversationId: string): boolean {
    if (this.taken.has(conversationId)) {
      return false;
    }
    this.taken.add(conversationId);
    return true;
  }

  release(conversationId: string): void {
    this.taken.delete(conversationId);
  }
}
