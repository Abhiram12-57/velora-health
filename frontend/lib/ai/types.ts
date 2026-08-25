import type { AIModel, AIProvider, Conversation, ConversationMessage, MedicalSummary, PromptSuggestion, SymptomAnalysis } from "@/types/ai";

export interface AIClient {
  providerId: string;
  modelId: string;
  sendMessage(message: string): Promise<ConversationMessage>;
  streamMessage(message: string): AsyncIterable<string>;
}

export interface AIProviderAdapter {
  id: string;
  name: string;
  getModels(): Promise<AIModel[]>;
  createConversation(title: string): Promise<Conversation>;
  generateSummary(input: string): Promise<MedicalSummary>;
  analyzeSymptoms(input: string): Promise<SymptomAnalysis>;
  getPromptSuggestions(): Promise<PromptSuggestion[]>;
}

export interface AIProviderRegistry {
  getProvider(providerId: string): Promise<AIProviderAdapter | undefined>;
  listProviders(): Promise<AIProvider[]>;
}
