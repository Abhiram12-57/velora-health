export interface ComponentStatus {
  status: "READY" | "ACTIVE" | "PENDING" | "ERROR" | "DISABLED";
  message: string;
  details?: Record<string, unknown>;
}

export interface ABDMStatus {
  mode: "sandbox" | "production" | "disabled";
  status: "CONNECTED" | "SANDBOX_READY" | "DISABLED";
  is_enabled: boolean;
  is_configured: boolean;
  gateway_url: string;
  cm_id: string;
  certification_status: "Not Certified" | "Certification in Progress" | "Certified";
  components: {
    abha: ComponentStatus;
    health_records: ComponentStatus;
    consent: ComponentStatus;
    hfr: ComponentStatus;
    hpr: ComponentStatus;
    uhi: ComponentStatus;
  };
  milestones: {
    M1_Identity: string;
    M2_HIP: string;
    M3_HIU: string;
  };
}

export interface AbhaStatus {
  is_connected: boolean;
  abha_number?: string | null;
  abha_address?: string | null;
  link_status?: string | null;
  last_synced_at?: string | null;
  consent_status?: string | null;
  is_sandbox_ready: boolean;
  voluntary_notice: string;
}

export interface AbhaInitResult {
  transaction_id: string;
  auth_method: string;
  message: string;
  is_demo_mode: boolean;
}

export interface AbhaVerifyResult {
  success: boolean;
  message: string;
  abha_number: string;
  abha_address: string;
  is_demo_mode: boolean;
}

export interface ConsentRequest {
  id: number;
  consent_request_id: string;
  consent_artefact_id?: string | null;
  requester_type: string;
  requester_name: string;
  requester_id: string;
  facility_name: string;
  purpose: string;
  purpose_text: string;
  categories: string[];
  status: "REQUESTED" | "GRANTED" | "DENIED" | "REVOKED" | "EXPIRED";
  duration_type: string;
  valid_from: string;
  valid_to: string;
  granted_at?: string | null;
  denied_at?: string | null;
  revoked_at?: string | null;
  created_at: string;
}

export interface ExternalRecordProvenance {
  source_system: string;
  source_facility: string;
  facility_hfr_id?: string | null;
  record_type: string;
  record_date: string;
  external_identifier: string;
  consent_reference?: string | null;
  retrieved_at: string;
}

export interface UnifiedTimelineRecord {
  id: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  source_origin: "VELORA" | "ABDM";
  provenance?: ExternalRecordProvenance;
  details?: Record<string, unknown>;
}

export interface HFRFacility {
  hfr_id: string;
  facility_name: string;
  facility_type: string;
  state: string;
  district: string;
  address?: string;
  contact_number?: string;
  is_verified: boolean;
  is_demo_data: boolean;
}

export interface HPRProfessional {
  hpr_id: string;
  name: string;
  registration_number: string;
  system_of_medicine: string;
  qualifications?: string;
  facility_hfr_id?: string;
  is_verified: boolean;
  is_demo_data: boolean;
}

export interface UHIService {
  service_id: string;
  service_name: string;
  provider_name: string;
  facility_hfr_id: string;
  category: string;
  consultation_mode: string;
  estimated_fee: number;
}
