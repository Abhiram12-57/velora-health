import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChatWindow } from "@/components/ai/ChatWindow";
import { ConversationList } from "@/components/ai/ConversationList";
import { EmptyState } from "@/components/ai/EmptyState";
import { PromptSuggestions } from "@/components/ai/PromptSuggestions";
import type { Conversation, PromptSuggestion } from "@/types/ai";

describe("AI foundation", () => {
  it("renders chat content", () => {
    const markup = renderToStaticMarkup(<ChatWindow messages={[{ id: "1", role: "assistant", content: "Hello", createdAt: "now" }]} />);
    expect(markup).toContain("Hello");
  });

  it("renders empty state messaging", () => {
    const markup = renderToStaticMarkup(<EmptyState title="No conversations" description="No AI conversations yet." />);
    expect(markup).toContain("No conversations");
    expect(markup).toContain("No AI conversations yet.");
  });

  it("renders a conversation list", () => {
    const conversations: Conversation[] = [
      {
        id: "conversation-1",
        title: "Care plan",
        providerId: "openai",
        modelId: "placeholder-model",
        messages: [],
        metadata: { topic: "care", tags: [], isPinned: false },
        createdAt: "now",
        updatedAt: "now",
      },
    ];

    const markup = renderToStaticMarkup(<ConversationList conversations={conversations} />);
    expect(markup).toContain("Care plan");
  });

  it("renders prompt suggestions", () => {
    const suggestions: PromptSuggestion[] = [{ id: "s1", label: "Summarize my care plan", description: "Get a quick summary" }];
    const markup = renderToStaticMarkup(<PromptSuggestions suggestions={suggestions} />);
    expect(markup).toContain("Summarize my care plan");
  });
});
