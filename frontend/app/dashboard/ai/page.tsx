"use client";

import { useEffect, useState } from "react";
import {
  AIStatusBadge,
  ChatInput,
  ChatWindow,
  EmptyState,
  HospitalDirectoryCard,
  LoadingConversation,
  TypingIndicator,
} from "@/components/ai";
import { useChat } from "@/hooks/useChat";
import { useConversation } from "@/hooks/useConversation";
import { clearConversation, getConversation } from "@/lib/api/ai";
import type { ConversationMessage, PromptSuggestion } from "@/types/ai";
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  Edit2,
  MessageSquare,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PROMPT_CHIPS: PromptSuggestion[] = [
  { id: "p1", label: "What is hemoglobin?", description: "Learn normal reference values and causes of low hemoglobin." },
  { id: "p2", label: "I have knee pain", description: "Explore causes, self-care guidance, and red flag signs." },
  { id: "p3", label: "What is HbA1c?", description: "Understand 3-month average blood glucose testing." },
  { id: "p4", label: "What should I eat if I have high cholesterol?", description: "Heart-healthy dietary strategies." },
  { id: "p5", label: "What does my blood report mean?", description: "Guidance on laboratory test ranges." },
  { id: "p6", label: "What should I ask my doctor?", description: "Prepare meaningful questions for consultation." },
];

export default function AIDashboardPage() {
  const { data: conversations, loading: conversationsLoading, refresh, create, rename, remove } = useConversation();
  const { loading: chatLoading, error: chatError, submit } = useChat();

  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [activeConvTitle, setActiveConvTitle] = useState<string>("Active Conversation");
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [includeHealthContext, setIncludeHealthContext] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [activeContextTab, setActiveContextTab] = useState<"prompts" | "emergency" | "hospitals">("prompts");
  const [receivedResponse, setReceivedResponse] = useState(false);

  // Load conversation messages when activeConvId changes
  useEffect(() => {
    let ignore = false;
    if (!activeConvId) {
      setMessages([]);
      return;
    }

    async function loadConv() {
      const detail = await getConversation(activeConvId!);
      if (!ignore && detail) {
        setMessages(detail.messages);
        setActiveConvTitle(detail.title);
      }
    }
    void loadConv();
    return () => {
      ignore = true;
    };
  }, [activeConvId]);

  // Set first conversation as active if none selected
  useEffect(() => {
    if (!activeConvId && conversations.length > 0) {
      setActiveConvId(conversations[0].id);
      setActiveConvTitle(conversations[0].title);
    }
  }, [conversations, activeConvId]);

  const handleNewChat = async () => {
    const newConv = await create("New Conversation");
    if (newConv) {
      setActiveConvId(newConv.id);
      setActiveConvTitle(newConv.title);
      setMessages([]);
    }
  };

  const handleRenameSubmit = async () => {
    if (activeConvId && editTitle.trim()) {
      await rename(activeConvId, editTitle.trim());
      setActiveConvTitle(editTitle.trim());
      setIsRenaming(false);
    }
  };

  const handleClear = async () => {
    if (activeConvId && window.confirm("Clear all messages in this conversation?")) {
      await clearConversation(activeConvId);
      setMessages([]);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Delete this conversation?")) {
      await remove(id);
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
    }
  };

  const handleSubmit = async (userTextOverride?: string) => {
    if (chatLoading) return;
    const textToSend = userTextOverride || draft;
    if (!textToSend.trim()) return;

    // Ensure we have an active conversation
    let convId = activeConvId;
    if (!convId) {
      const newConv = await create("New Conversation");
      if (newConv) {
        convId = newConv.id;
        setActiveConvId(convId);
        setActiveConvTitle(newConv.title);
      }
    }

    const userMsg: ConversationMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: textToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setDraft("");

    const assistantMsg = await submit({
      message: textToSend,
      conversationId: convId || undefined,
      includeHealthContext,
    });

    if (assistantMsg) {
      setMessages((prev) => [...prev, assistantMsg]);
      setReceivedResponse(true);
      void refresh();
    }
  };

  const handleRegenerate = async () => {
    // Find last user query
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (lastUserMsg) {
      await handleSubmit(lastUserMsg.content);
    }
  };

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground">Velora Health Assistant</h1>
            <Sparkles className="h-4 w-4 text-primary" />
            <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
              Health education
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Ask a health education question. Saved records are excluded unless you opt in.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AIStatusBadge status={chatLoading ? "checking" : chatError ? "error" : receivedResponse ? "response received" : "not tested"} />
          <Button
            onClick={handleNewChat}
            size="sm"
            className="h-8 gap-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </Button>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-xs text-muted-foreground flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-primary shrink-0" />
          <p>
            <strong>Health information:</strong> AI can make mistakes. Use answers as a starting point and check medical decisions with a qualified clinician.
          </p>
        </div>
      </div>

      {/* Focused chat layout with optional history and help */}
      <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* LEFT PANEL: Conversation History */}
        <aside className="rounded-2xl border border-border bg-card/80 p-3 space-y-3 flex flex-col min-h-[420px] h-[min(70vh,620px)] overflow-hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Chat History</span>
            </h3>
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {conversations.length} {conversations.length === 1 ? "chat" : "chats"}
            </span>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
            />
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {conversationsLoading ? (
              <LoadingConversation />
            ) : filteredConversations.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                {searchTerm ? "No matching chats." : "No conversations yet. Start one!"}
              </p>
            ) : (
              filteredConversations.map((c) => {
                const isActive = c.id === activeConvId;
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveConvId(c.id);
                      setActiveConvTitle(c.title);
                    }}
                    className={`group relative flex flex-col gap-1 p-2.5 rounded-xl cursor-pointer transition text-xs border ${
                      isActive
                        ? "bg-primary/10 border-primary/30 text-foreground font-medium"
                        : "border-transparent hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-semibold text-[12px]">{c.title}</span>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(c.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-destructive transition"
                        title="Delete chat"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    {c.last_message_preview && (
                      <p className="text-[10px] text-muted-foreground/80 truncate">{c.last_message_preview}</p>
                    )}
                    <span className="text-[9px] text-muted-foreground/60 tabular-nums">
                      {new Date(c.updated_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* CENTER PANEL: Main Chat Area */}
        <main className="rounded-2xl border border-border bg-card/90 flex min-w-0 flex-col min-h-[520px] h-[min(70vh,620px)] overflow-hidden shadow-sm lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {/* Active Chat Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-border/70 bg-muted/20">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Bot className="h-4 w-4" />
              </div>
              {isRenaming ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="rounded-lg border border-border bg-background px-2 py-0.5 text-xs font-semibold focus:outline-none"
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && void handleRenameSubmit()}
                  />
                  <Button size="sm" variant="ghost" onClick={handleRenameSubmit} className="h-6 w-6 p-0">
                    <Check className="h-3.5 w-3.5 text-primary" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 truncate">
                  <h2 className="text-sm font-bold text-foreground truncate">{activeConvTitle}</h2>
                  {activeConvId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditTitle(activeConvTitle);
                        setIsRenaming(true);
                      }}
                      className="text-muted-foreground hover:text-foreground p-0.5"
                      title="Rename conversation"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  className="h-7 text-xs text-muted-foreground hover:text-destructive gap-1 px-2"
                >
                  <Trash2 className="h-3 w-3" />
                  <span className="hidden sm:inline">Clear Chat</span>
                </Button>
              )}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/80 bg-muted/10 p-8 text-center space-y-5 my-auto">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Activity className="h-6 w-6 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-foreground">How can I assist your health today?</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Ask symptom questions, request blood report interpretations, or explore preventive care topics.
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 text-left pt-1 max-w-md mx-auto">
                  {PROMPT_CHIPS.slice(0, 4).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => void handleSubmit(chip.label)}
                      className="rounded-xl border border-border bg-card/80 p-2.5 hover:border-primary/40 hover:bg-primary/5 transition text-left text-xs space-y-0.5"
                    >
                      <p className="font-semibold text-foreground flex items-center justify-between">
                        <span>{chip.label}</span>
                        <Sparkles className="h-3 w-3 text-primary opacity-75" />
                      </p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">{chip.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ChatWindow messages={messages} onRegenerate={handleRegenerate} />
            )}

            {chatLoading && <TypingIndicator />}
            {chatError && <EmptyState title="Message Failed" description={chatError} />}
          </div>

          {/* Chat Input */}
          <div className="p-3 border-t border-border/70 bg-card/50">
            <div className="mb-2 flex flex-col gap-1.5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>Your message and recent chat turns go to the configured AI provider. Saved health records stay out unless you opt in.</p>
              <label className="inline-flex shrink-0 items-center gap-2 font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={includeHealthContext}
                  onChange={(event) => setIncludeHealthContext(event.target.checked)}
                  className="h-3.5 w-3.5 accent-primary"
                />
                Include my records
              </label>
            </div>
            <ChatInput value={draft} onChange={setDraft} onSubmit={() => void handleSubmit()} />
          </div>
        </main>

        {/* RIGHT PANEL: Context & Safety Inspector */}
        <details className="rounded-2xl border border-border bg-card/80 p-4 lg:col-start-1 lg:col-span-2">
          <summary className="cursor-pointer list-none text-sm font-semibold text-foreground marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Quick prompts and safety information</summary>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
          {/* Tabs header */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-muted/60 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveContextTab("prompts")}
              className={`py-1 rounded-lg text-[11px] transition ${
                activeContextTab === "prompts"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Suggested
            </button>
            <button
              type="button"
              onClick={() => setActiveContextTab("emergency")}
              className={`py-1 rounded-lg text-[11px] transition ${
                activeContextTab === "emergency"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Red Flags
            </button>
            <button
              type="button"
              onClick={() => setActiveContextTab("hospitals")}
              className={`py-1 rounded-lg text-[11px] transition ${
                activeContextTab === "hospitals"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Hospitals
            </button>
          </div>

          {/* Context Tab Content */}
          {activeContextTab === "prompts" && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>Suggested questions</span>
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Choose a prompt to start a conversation:
              </p>
              <div className="space-y-1.5 pt-1">
                {PROMPT_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => void handleSubmit(chip.label)}
                    className="w-full text-left p-2.5 rounded-xl border border-border bg-background/80 hover:border-primary/40 hover:bg-primary/5 transition text-xs space-y-0.5"
                  >
                    <p className="font-semibold text-foreground flex items-center justify-between">
                      <span>{chip.label}</span>
                      <MessageSquare className="h-3 w-3 text-primary opacity-60" />
                    </p>
                    <p className="text-[10px] text-muted-foreground">{chip.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeContextTab === "emergency" && (
            <div className="space-y-2">
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-bold">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Emergency Red Flags</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Do not rely on chat for acute critical events. Call emergency services (108 / 112 in India) immediately for:
                </p>
                <ul className="list-disc list-inside text-[11px] text-foreground space-y-1">
                  <li>Severe crushing chest pain or pressure</li>
                  <li>BE-FAST stroke signs (facial drop, arm weakness, slurred speech)</li>
                  <li>Severe acute breathlessness at rest</li>
                  <li>Sudden thunderclap worst headache of life</li>
                  <li>Loss of consciousness, seizure, or confusion</li>
                  <li>Coughing or vomiting blood</li>
                </ul>
              </div>
            </div>
          )}

          {activeContextTab === "hospitals" && (
            <div className="space-y-2">
              <HospitalDirectoryCard />
            </div>
          )}

          </div>
        </details>
      </div>
    </div>
  );
}
