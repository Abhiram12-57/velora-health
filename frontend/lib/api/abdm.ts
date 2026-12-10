import { apiClient } from "./client";
import type {
  ABDMStatus,
  AbhaInitResult,
  AbhaStatus,
  AbhaVerifyResult,
  ConsentRequest,
  HFRFacility,
  HPRProfessional,
  UHIService,
  UnifiedTimelineRecord,
} from "@/types/abdm";

export async function getABDMStatus(): Promise<ABDMStatus> {
  return apiClient.get<ABDMStatus>("/abdm/status");
}

export async function getAbhaStatus(): Promise<AbhaStatus> {
  return apiClient.get<AbhaStatus>("/abdm/abha/status");
}

export async function initAbhaLink(authMethod: string, value: string): Promise<AbhaInitResult> {
  return apiClient.post<AbhaInitResult, { auth_method: string; value: string }>("/abdm/abha/init", {
    auth_method: authMethod,
    value,
  });
}

export async function verifyAbhaLink(
  transactionId: string,
  otp: string,
  preferredAddress?: string,
): Promise<AbhaVerifyResult> {
  return apiClient.post<
    AbhaVerifyResult,
    { transaction_id: string; otp: string; abha_address_preference?: string }
  >("/abdm/abha/verify", {
    transaction_id: transactionId,
    otp,
    abha_address_preference: preferredAddress,
  });
}

export async function unlinkAbha(): Promise<{ message: string }> {
  return apiClient.post<{ message: string }, Record<string, never>>("/abdm/abha/unlink", {});
}

export async function listConsentRequests(statusFilter?: string): Promise<ConsentRequest[]> {
  const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
  return apiClient.get<ConsentRequest[]>(`/abdm/consent/requests${query}`);
}

export async function grantConsent(
  consentRequestId: string,
  selectedCategories: string[],
  duration: string,
  customValidTo?: string,
): Promise<ConsentRequest> {
  return apiClient.post<
    ConsentRequest,
    { selected_categories: string[]; duration: string; custom_valid_to?: string }
  >(`/abdm/consent/requests/${consentRequestId}/grant`, {
    selected_categories: selectedCategories,
    duration,
    custom_valid_to: customValidTo,
  });
}

export async function denyConsent(
  consentRequestId: string,
  reason?: string,
): Promise<ConsentRequest> {
  return apiClient.post<ConsentRequest, { reason?: string }>(
    `/abdm/consent/requests/${consentRequestId}/deny`,
    { reason },
  );
}

export async function revokeConsent(consentRequestId: string): Promise<ConsentRequest> {
  return apiClient.post<ConsentRequest, Record<string, never>>(
    `/abdm/consent/requests/${consentRequestId}/revoke`,
    {},
  );
}

export async function getUnifiedTimeline(source?: string): Promise<UnifiedTimelineRecord[]> {
  const query = source && source !== "ALL" ? `?source=${encodeURIComponent(source)}` : "";
  return apiClient.get<UnifiedTimelineRecord[]>(`/abdm/records/unified-timeline${query}`);
}

export async function searchHFRFacilities(params?: {
  q?: string;
  type?: string;
  state?: string;
  district?: string;
}): Promise<HFRFacility[]> {
  const searchParams = new URLSearchParams();
  if (params?.q) searchParams.set("q", params.q);
  if (params?.type && params.type !== "all") searchParams.set("type", params.type);
  if (params?.state) searchParams.set("state", params.state);
  if (params?.district) searchParams.set("district", params.district);

  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return apiClient.get<HFRFacility[]>(`/abdm/facilities/search${query}`);
}

export async function searchHPRProfessionals(params?: {
  q?: string;
  system?: string;
  reg_no?: string;
}): Promise<HPRProfessional[]> {
  const searchParams = new URLSearchParams();
  if (params?.q) searchParams.set("q", params.q);
  if (params?.system && params.system !== "all") searchParams.set("system", params.system);
  if (params?.reg_no) searchParams.set("reg_no", params.reg_no);

  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return apiClient.get<HPRProfessional[]>(`/abdm/professionals/search${query}`);
}

export async function discoverUHIServices(specialty?: string): Promise<UHIService[]> {
  const query = specialty ? `?specialty=${encodeURIComponent(specialty)}` : "";
  return apiClient.get<UHIService[]>(`/abdm/uhi/services${query}`);
}
