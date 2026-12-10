import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getABDMStatus,
  getAbhaStatus,
  grantConsent,
  initAbhaLink,
  listConsentRequests,
  revokeConsent,
  searchHFRFacilities,
  searchHPRProfessionals,
  getUnifiedTimeline,
} from "@/lib/api/abdm";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

afterEach(() => fetchMock.mockReset());

describe("ABDM API client", () => {
  it("fetches ABDM status and asserts 'Not Certified' per guidelines", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        mode: "sandbox",
        status: "SANDBOX_READY",
        is_enabled: true,
        is_configured: false,
        gateway_url: "https://dev.abdm.gov.in",
        cm_id: "sbx",
        certification_status: "Not Certified",
        components: {
          abha: { status: "READY", message: "ABHA adapter ready" },
          consent: { status: "READY", message: "Consent manager ready" },
        },
        milestones: {
          M1_Identity: "Implemented",
          M2_HIP: "Ready",
          M3_HIU: "Ready",
        },
      })
    );

    const status = await getABDMStatus();
    expect(status.certification_status).toBe("Not Certified");
    expect(status.mode).toBe("sandbox");
    expect(status.components.abha.status).toBe("READY");
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe("/api/abdm/status");
  });

  it("fetches ABHA status with voluntary participation notice", async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        is_connected: true,
        abha_number: "91-XXXX-XXXX-1234",
        abha_address: "rohan.verma@sbx",
        link_status: "ACTIVE",
        is_sandbox_ready: true,
        voluntary_notice: "ABHA creation and linking is strictly voluntary.",
      })
    );

    const res = await getAbhaStatus();
    expect(res.is_connected).toBe(true);
    expect(res.abha_address).toBe("rohan.verma@sbx");
    expect(res.voluntary_notice).toContain("voluntary");
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe("/api/abdm/abha/status");
  });

  it("initiates and grants consent with granular categories and duration", async () => {
    fetchMock
      .mockResolvedValueOnce(
        json([
          {
            id: 1,
            consent_request_id: "req_apollo_123",
            requester_name: "Dr. Arvind Sharma",
            facility_name: "Apollo Hospital",
            status: "REQUESTED",
            purpose: "CAETR",
            purpose_text: "Care Management",
            categories: ["Prescription", "DiagnosticReport"],
            duration_type: "48_HOURS",
            valid_from: "2026-09-05T10:00:00Z",
            valid_to: "2026-09-07T10:00:00Z",
            created_at: "2026-09-05T10:00:00Z",
          },
        ])
      )
      .mockResolvedValueOnce(
        json({
          id: 1,
          consent_request_id: "req_apollo_123",
          consent_artefact_id: "art_99182",
          status: "GRANTED",
          categories: ["Prescription"],
          duration_type: "24_HOURS",
          valid_from: "2026-09-05T10:00:00Z",
          valid_to: "2026-09-06T10:00:00Z",
          created_at: "2026-09-05T10:00:00Z",
        })
      );

    const requests = await listConsentRequests();
    expect(requests).toHaveLength(1);
    expect(requests[0].consent_request_id).toBe("req_apollo_123");

    const granted = await grantConsent("req_apollo_123", ["Prescription"], "24_HOURS");
    expect(granted.status).toBe("GRANTED");
    expect(granted.consent_artefact_id).toBe("art_99182");
    expect(granted.categories).toEqual(["Prescription"]);
  });

  it("fetches unified health timeline merging native and external ABDM records", async () => {
    fetchMock.mockResolvedValueOnce(
      json([
        {
          id: "abdm-rec-1",
          title: "DiagnosticReport: Apollo Hospital",
          date: "2026-09-05T10:00:00Z",
          category: "DiagnosticReport",
          summary: "Lipid Profile (Normal)",
          source_origin: "ABDM",
          provenance: {
            source_system: "ABDM Gateway v3",
            source_facility: "Apollo Hospital",
            facility_hfr_id: "IN0710000012",
            record_type: "DiagnosticReport",
            record_date: "2026-09-05T10:00:00Z",
            external_identifier: "EXT-APOLLO-1",
            retrieved_at: "2026-09-05T10:00:00Z",
          },
        },
      ])
    );

    const timeline = await getUnifiedTimeline();
    expect(timeline).toHaveLength(1);
    expect(timeline[0].source_origin).toBe("ABDM");
    expect(timeline[0].provenance?.source_facility).toBe("Apollo Hospital");
    expect(timeline[0].provenance?.external_identifier).toBe("EXT-APOLLO-1");
  });

  it("searches HFR and HPR registries with demo data verification", async () => {
    fetchMock
      .mockResolvedValueOnce(
        json([
          {
            hfr_id: "IN0710000001",
            facility_name: "AIIMS New Delhi",
            facility_type: "Hospital",
            state: "Delhi",
            district: "New Delhi",
            is_verified: true,
            is_demo_data: true,
          },
        ])
      )
      .mockResolvedValueOnce(
        json([
          {
            hpr_id: "HPR-91-1029-4481",
            name: "Dr. Devi Shetty",
            registration_number: "KMC-20188",
            system_of_medicine: "Allopathy",
            is_verified: true,
            is_demo_data: true,
          },
        ])
      );

    const facilities = await searchHFRFacilities({ type: "Hospital" });
    expect(facilities[0].facility_name).toBe("AIIMS New Delhi");
    expect(facilities[0].is_demo_data).toBe(true);

    const docs = await searchHPRProfessionals({ system: "Allopathy" });
    expect(docs[0].name).toBe("Dr. Devi Shetty");
    expect(docs[0].system_of_medicine).toBe("Allopathy");
    expect(docs[0].is_demo_data).toBe(true);
  });
});
