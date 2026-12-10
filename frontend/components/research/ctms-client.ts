export async function ctmsRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof body === "object" && body !== null && "detail" in body ? body.detail : null;
    const message = typeof detail === "string"
      ? detail
      : Array.isArray(detail) ? detail.map(item => typeof item === "object" && item !== null && "msg" in item && typeof item.msg === "string" ? item.msg : "Invalid field").join("; ")
      : response.status === 403 ? "You are not authorized for this trial."
        : response.status === 409 ? "This record already exists."
          : "The CTMS request could not be completed.";
    throw new Error(message);
  }
  return body as T;
}

export type TrialSite = {
  id: number;
  site_code: string;
  facility_name: string;
  organization: string;
  city: string;
  state: string;
  investigator_name: string;
  coordinator_name?: string | null;
  target_participants: number;
  status: string;
};

export type TrialInvestigator = {
  id: number;
  site_id: number;
  full_name: string;
  role: string;
  qualification?: string | null;
  registration_information?: string | null;
  email?: string | null;
  phone?: string | null;
  is_active: boolean;
};

export type TrialProtocolVersion = {
  id: number;
  version: string;
  amendment_number: number;
  primary_endpoints: string;
  secondary_endpoints?: string | null;
  visit_schedule?: string | null;
  assessments_schedule?: string | null;
  approval_status: string;
  effective_date?: string | null;
};

export type TrialParticipant = { id: number; subject_id: string };
