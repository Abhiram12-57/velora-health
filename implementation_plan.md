# Velora Health Unified SIH Implementation Plan

## Architectural Overview
Velora Health is evolved into a unified, modular healthcare platform supporting personal digital health and both Smart India Hackathon (SIH) problem statements:
1. **SIH26093 (MoSJE)**: AI-Based Real-Time Stress & Trauma Assessment Module for Victims/Complainants (NHAA 14566, Tele-MANAS 14416 integration).
2. **SIH26046 (Ministry of Ayush / AIIA)**: AIIA Clinical Trials Dashboard — GCP-compliant, CDISC/FHIR-interoperable Clinical Trial Management System (CTMS) for Ayurveda and Integrative Health research with CTRI/NDCT Rules 2019 tracking and Pharmacovigilance.

---

## 1. Existing System Preservation (Zero Regressions)
- **Authentication**: JWT access + rotating refresh tokens, Bcrypt hashing, password reset.
- **Clinical Core**: Patients, Doctors, Appointments, Medical Records, Prescriptions, Document Vault.
- **AI & OCR**: Multi-turn AI assistant, local medical knowledge base fallback, RapidOCR/PyMuPDF text extraction, document-grounded Q&A.
- **Interoperability**: ABDM sandbox architecture (ABHA, Consents, HFR, HPR, UHI), NRCeS FHIR R4 converter.
- **Quality Gates**: All 108 backend pytest tests, 34 frontend tests, TypeScript (`tsc --noEmit`), and Next.js production build (`npm run build`) must continue to pass cleanly.

---

## 2. Module 1: SIH26093 — Mental Wellness & Trauma Assessment Engine
- **Models**:
  - `StressAssessment`: Assessment session linked to User/Patient, assessment type (general stress, trauma screening, workplace/academic pressure), overall score, severity category (`MINIMAL`, `MILD`, `MODERATE`, `SEVERE`), safety risk flag, crisis contact trigger, clinician referral recommendation.
  - `StressAssessmentResponse`: Individual question responses, category tags, item scores, response text/weight.
- **Assessment Engine**:
  - Validated screening items across 8 categories: Stress, Trauma-related symptoms, Sleep, Emotional wellbeing, Lifestyle, Social support, Work/study pressure, Recent life changes.
  - Objective scoring algorithm computing category-specific subscores and composite risk index.
  - Safety detection: Instant alert when answers indicate severe distress or immediate risk, recommending verified crisis helplines (NHAA 14566, Tele-MANAS 14416, KIRAN 1800-599-0019) with clear disclaimers that it is a screening instrument and not a clinical diagnosis.
- **AI Integration**:
  - Educational explanation grounded in screening results (safe wellness guidance, questions to ask a doctor/therapist).
  - One-click integration with Velora appointment booking for professional consultation.
- **Routes & Services**:
  - `POST /api/assessments/start`
  - `GET /api/assessments/questions`
  - `POST /api/assessments/{id}/submit`
  - `GET /api/assessments/history`
  - `GET /api/assessments/{id}/summary`

---

## 3. Module 2: SIH26046 — AIIA Clinical Research & CTMS Engine
- **Models**:
  - `ClinicalTrial`: Trial ID, Title, Acronym, Phase, Sponsor, Principal Investigator, Intervention (Ayurvedic/Integrative), Status (Draft -> Active -> Completed), Sample sizes, Target dates.
  - `TrialProtocol`: Protocol code, version, objectives, endpoints, eligibility criteria, visit schedule specification.
  - `ResearchSite`: Site name, institution/hospital, site code, investigator, coordinator, recruitment target, status.
  - `TrialParticipant`: Anonymized Subject ID, trial link, site link, screening date, enrollment date, randomization cohort/arm, status (Screened, Enrolled, Active, Completed, Withdrawn).
  - `TrialVisit`: Subject link, visit number/name, scheduled date, actual date, status (Scheduled, Completed, Missed, Rescheduled, Cancelled), clinical notes, CRF completion status.
  - `ProtocolDeviation`: Deviation code, trial, site, participant, category, severity (`MINOR`, `MAJOR`, `CRITICAL`), description, CAPA plan, resolution status.
  - `EthicsSubmission`: Institutional Ethics Committee (IEC/IRB) name, submission date, status (`SUBMITTED`, `UNDER_REVIEW`, `MODIFICATION_REQUIRED`, `APPROVED`, `REJECTED`, `EXPIRED`), approval number, valid until date.
  - `RegulatorySubmission`: CTRI registration number, status (`NOT_APPLIED`, `SUBMITTED`, `REGISTERED`, `UNDER_QUERY`), NDCT Rules 2019 checklist items, approval date, annual report deadlines.
  - `AdverseEvent`: AE/SAE classification, participant, trial, onset date, severity (`MILD`, `MODERATE`, `SEVERE`, `LIFE_THREATENING`, `DEATH`), seriousness criteria, suspected intervention (Ayush formulation / concomitant drugs), causality assessment (WHO-UMC / Naranjo oriented), outcome, status.
  - `TrialMilestone`: Milestone name, target date, completion date, status.
  - `TrialDocument`: Protocol docs, ethics approvals, ICFs, OCR processed text, AI summaries.
  - `TrialAuditEvent`: Immutable log of CTMS actions, user, timestamp, previous value, new value.
- **CTMS Services & Role KPIs**:
  - Investigator Dashboard: Recruitment rate, overdue visits, active deviations, safety alerts.
  - Coordinator (CRC) Dashboard: Upcoming visit tasks, incomplete CRFs, query flags.
  - Ethics Committee Dashboard: Pending reviews, expiring approvals, safety reports.
  - Sponsor / Monitor Dashboard: Multi-site enrollment progress, milestone completion, data quality metrics.
  - Regulatory Officer Dashboard: CTRI timeline, NDCT 2019 compliance adherence, renewal tracking.
- **AI Research Assistant**:
  - Trial-specific grounded Q&A ("Summarize trial protocol", "How many participants enrolled across sites?", "Unresolved protocol deviations", "Active adverse events").
  - Research Document OCR & grounding (Protocols, IEC letters).
- **Interoperability (FHIR / CDISC)**:
  - Extension of `FHIRConverter` with NRCeS/HL7 `ResearchStudy` and `ResearchSubject`.
  - CDISC-oriented tabular mapping for trial domains (DM, AE, SV, DS).

---

## 4. Frontend Workspace & Navigation Architecture
- **Unified Navigation**:
  - `HEALTH`: Overview, AI Assistant, Medical Records, Documents, Appointments, Medications, Labs, Health Timeline, **Mental Wellness (SIH26093)**.
  - `RESEARCH`: **Clinical Trials (SIH26046)**, Trial Workspace, Participants, Visits, Ethics & Regulatory, Pharmacovigilance, Research Documents, Analytics.
  - `INTEROPERABILITY`: ABDM Hub, ABHA, Consents, FHIR & CDISC Standards.
- **Pages & Components**:
  - `/dashboard/wellness`: Comprehensive assessment flow, stress/trauma screening questions, real-time scoring, emergency helpline banner, trend charts, AI recommendations, doctor booking link.
  - `/dashboard/research`: Comprehensive CTMS portal with Trial switcher, role-based KPI metrics, Participant management, Visit calendar, Protocol Deviations tracker, Ethics/Regulatory CTRI tracker, Pharmacovigilance AE/SAE management, Data Quality score, and AI Research Assistant.
  - Reusable design system: Velora Emerald (`#0F9D8A`), Deep Navy (`#12304A`), Amber Accent (`#FFB547`), clean typography, glass cards, badges, dark/light mode compatibility.

---

## 5. Verification & Testing Matrix
1. Run backend unit & integration tests covering new assessment and CTMS endpoints.
2. Ensure existing 108 backend tests pass without error.
3. Run frontend unit tests (`npm test`).
4. Type-check with `npx tsc --noEmit`.
5. Lint with `npm run lint`.
6. Build with `npm run build`.
7. Manual end-to-end browser walkthrough for both SIH problem statements.
