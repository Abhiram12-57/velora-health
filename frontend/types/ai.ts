export type MessageRole = "user" | "assistant" | "system";

export interface AIProvider {
  id: string;
  name: string;
  version: string;
  capabilities: string[];
}

export interface ConversationMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  providerId: string;
  modelId: string;
  messages: ConversationMessage[];
  metadata: ConversationMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface ChatRequest {
  conversationId?: string;
  message: string;
  providerId?: string;
  modelId?: string;
}

export interface ChatResponse {
  conversationId: string;
  message: ConversationMessage;
  providerId: string;
  modelId: string;
}

export interface StreamingChunk {
  id: string;
  delta: string;
  done: boolean;
}

export interface MedicalSummary {
  id: string;
  title: string;
  summary: string;
  generatedAt: string;
  confidence: number;
}

export interface SymptomAnalysis {
  id: string;
  title: string;
  summary: string;
  severity: "low" | "moderate" | "high";
  generatedAt: string;
}

export interface PromptSuggestion {
  id: string;
  label: string;
  description: string;
}

export interface AIModel {
  id: string;
  providerId: string;
  name: string;
  description: string;
}

export interface ConversationMetadata {
  topic: string;
  tags: string[];
  isPinned: boolean;
}
