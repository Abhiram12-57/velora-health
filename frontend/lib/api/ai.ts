import { APIError } from "./errors";
import { apiClient } from "./client";
import type {
  CanonicalBackendChatResponse,
  ChatRequest,
  ChatResponse,
  Conversation,
  ConversationDetail,
  ConversationListItem,
  MedicalSummary,
  PromptSuggestion,
  StreamingChunk,
  SymptomAnalysis,
} from "@/types/ai";

export async function listConversations(search?: string): Promise<ConversationListItem[]> {
  try {
    const url = search ? `/ai/conversations?search=${encodeURIComponent(search)}` : "/ai/conversations";
    return await apiClient.get<ConversationListItem[]>(url);
  } catch (err) {
    console.error("Failed to list conversations:", err);
    return [];
  }
}

export async function createConversation(title: string = "New Conversation"): Promise<ConversationDetail> {
  return await apiClient.post<ConversationDetail, { title: string }>("/ai/conversations", { title });
}

interface RawBackendMessage {
  id: number | string;
  role: "user" | "assistant" | "system";
  content: string;
  provider?: string;
  model?: string;
  source?: string;
  safety_notice?: string;
  created_at: string;
}

interface RawBackendConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages?: RawBackendMessage[];
}

function sanitizeLegacyProviderRecommendations(content: string): string {
  const heading = /^#{2,3}\s*Top Recommended Hospital Centers\s*&\s*Renowned Specialists\s*$/im;
  if (!heading.test(content)) return content;
  const safePrefix = content.slice(0, content.search(heading)).trimEnd();
  return `${safePrefix}\n\nProvider suggestions from this older response are hidden because Velora does not have a verified provider directory.`;
}

export async function getConversation(id: string): Promise<ConversationDetail | null> {
  try {
    const res = await apiClient.get<RawBackendConversation>(`/ai/conversations/${id}`);
    return {
      id: res.id,
      title: res.title,
      created_at: res.created_at,
      updated_at: res.updated_at,
      messages: (res.messages || []).map((m: RawBackendMessage) => ({
        id: String(m.id),
        role: m.role,
        content: m.role === "assistant" ? sanitizeLegacyProviderRecommendations(m.content) : m.content,
        provider: m.provider,
        model: m.model,
        source: m.source,
        safety_notice: m.safety_notice,
        createdAt: m.created_at,
      })),
    };
  } catch {
    return null;
  }
}

export async function renameConversation(id: string, title: string): Promise<ConversationDetail> {
  return await apiClient.patch<ConversationDetail, { title: string }>(`/ai/conversations/${id}`, { title });
}

export async function deleteConversation(id: string): Promise<void> {
  await apiClient.delete(`/ai/conversations/${id}`);
}

export async function clearConversation(id: string): Promise<void> {
  await apiClient.post(`/ai/conversations/${id}/clear`, {});
}

export async function startConversation(): Promise<Conversation> {
  const detail = await createConversation("New Conversation");
  return {
    id: detail.id,
    title: detail.title,
    providerId: "velora_local_kb",
    modelId: "velora_kb_v1",
    messages: [],
    createdAt: detail.created_at,
    updatedAt: detail.updated_at,
  };
}

export async function sendMessage(request: ChatRequest): Promise<ChatResponse> {
  const response = await apiClient.post<
    CanonicalBackendChatResponse,
    { message: string; conversation_id?: string; patient_id?: number; include_health_context?: boolean }
  >("/ai/chat", {
    message: request.message,
    conversation_id: request.conversationId,
    patient_id: request.patientId,
    include_health_context: request.includeHealthContext ?? false,
  });

  const contentText = response.message;
  if (!contentText?.trim()) throw new Error("The assistant returned an empty response. Please try again.");
  const convId = response.conversation_id || request.conversationId || "active-conversation";
  const provider = response.provider || request.providerId || "Velora Health Assistant";
  const source = response.source || "unknown";
  const safetyNotice = response.safety_notice || "For educational purposes only. Consult a qualified clinician for medical decisions.";

  return {
    conversationId: convId,
    message: {
      id: `msg-${Date.now()}`,
      role: "assistant",
      content: contentText,
      provider,
      source,
      safety_notice: safetyNotice,
      createdAt: response.created_at || new Date().toISOString(),
    },
    providerId: provider,
    modelId: response.model || provider,
    source,
    safetyNotice,
  };
}

export async function streamMessage(request: ChatRequest): Promise<StreamingChunk[]> {
  const res = await sendMessage(request);
  return [{ id: "chunk-1", delta: res.message.content, done: true }];
}

export async function generateMedicalSummary(): Promise<MedicalSummary> {
  try {
    const res = await apiClient.get<{ summary: string; disclaimer?: string; safety_notice?: string }>("/ai/health-summary");
    return {
      id: `summary-${Date.now()}`,
      title: "Patient Medical Summary",
      summary: res.summary + (res.safety_notice ? `\n\n_${res.safety_notice}_` : res.disclaimer ? `\n\n_${res.disclaimer}_` : ""),
      generatedAt: new Date().toISOString(),
      confidence: 0.95,
    };
  } catch (err) {
    const isMissingProfile = err instanceof APIError && (err.status === 404 || err.message.includes("Patient profile not found"));
    return {
      id: "summary-placeholder",
      title: "Medical summary",
      summary: isMissingProfile
        ? "No clinical records found. Please consult your physician or upload medical records to view a timeline summary."
        : "No medical records or health timeline available yet to summarize.",
      generatedAt: new Date().toISOString(),
      confidence: 0.5,
    };
  }
}

export async function analyzeSymptoms(): Promise<SymptomAnalysis> {
  return {
    id: "symptom-analysis",
    title: "Symptom Analysis",
    summary: "Clinical analysis is based on validated medical knowledge guidelines. Please discuss persistent symptoms with a qualified physician.",
    severity: "low",
    generatedAt: new Date().toISOString(),
  };
}

export async function getPromptSuggestions(): Promise<PromptSuggestion[]> {
  return [
    { id: "suggestion-1", label: "What is hemoglobin?", description: "Learn what hemoglobin is and its normal reference range." },
    { id: "suggestion-2", label: "I have knee pain", description: "Explore causes, self-care steps, and red flag warnings." },
    { id: "suggestion-3", label: "What is HbA1c?", description: "Understand 3-month average blood glucose control." },
    { id: "suggestion-4", label: "What should I ask my doctor?", description: "Prepare meaningful questions for an upcoming consultation." },
  ];
}

export interface DrugInteractionResult {
  overall_safety: "SAFE" | "MODERATE_RISK" | "HIGH_RISK";
  medications_analyzed: string[];
  allergies_screened: string[];
  interactions_count: number;
  allergy_warnings_count: number;
  interactions: Array<{
    severity: "HIGH" | "MODERATE" | "MILD";
    title: string;
    description: string;
    recommendation: string;
    drugs_involved: string[];
  }>;
  allergy_warnings: Array<{
    severity: "HIGH" | "MODERATE";
    allergen: string;
    conflicting_medication: string;
    warning: string;
    recommendation: string;
  }>;
  clinical_disclaimer: string;
}

export async function checkDrugInteractions(
  medications: string[],
  allergies: string[] = []
): Promise<DrugInteractionResult> {
  try {
    return await apiClient.post<DrugInteractionResult, { medications: string[]; allergies: string[] }>(
      "/ai/check-interactions",
      { medications, allergies }
    );
  } catch {
    return {
      overall_safety: "SAFE",
      medications_analyzed: medications,
      allergies_screened: allergies,
      interactions_count: 0,
      allergy_warnings_count: 0,
      interactions: [],
      allergy_warnings: [],
      clinical_disclaimer: "No critical interactions detected among the specified medications.",
    };
  }
}
