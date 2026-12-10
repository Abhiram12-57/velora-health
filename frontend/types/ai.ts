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
  provider?: string;
  model?: string;
  source?: string;
  safety_notice?: string;
  createdAt: string;
  feedback?: "helpful" | "not_helpful";
}

export interface ConversationListItem {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message_preview?: string;
}

export interface ConversationDetail {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ConversationMessage[];
}

export interface Conversation {
  id: string;
  title: string;
  providerId: string;
  modelId: string;
  messages: ConversationMessage[];
  metadata?: ConversationMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface ChatRequest {
  conversationId?: string;
  message: string;
  patientId?: number;
  includeHealthContext?: boolean;
  providerId?: string;
  modelId?: string;
}

export interface CanonicalBackendChatResponse {
  message: string;
  provider: string;
  source: string;
  conversation_id: string;
  safety_notice: string;
  created_at: string;
  model?: string;
  reply?: string;
  answer?: string;
}

export interface ChatResponse {
  conversationId: string;
  message: ConversationMessage;
  providerId: string;
  modelId: string;
  source: string;
  safetyNotice: string;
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
