import type { ConversationMessage } from "@/types/ai";

export class PlaceholderAIClient {
  async sendMessage(message: string): Promise<ConversationMessage> {
    return {
      id: `message-${Date.now()}`,
      role: "assistant",
      content: `Placeholder AI response to: ${message}`,
      createdAt: new Date().toISOString(),
    };
  }

  async *streamMessage(message: string) {
    yield `Placeholder streaming response to: ${message}`;
  }
}
