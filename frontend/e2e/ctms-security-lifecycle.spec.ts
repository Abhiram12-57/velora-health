import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { backendDirectory, pythonExecutable } from "./runtime";

const password = "Velora-E2E-Only-Password-2046!";
const researcherAEmail = "velora.e2e.researcher-a@example.com";
const researcherBEmail = "velora.e2e.researcher-b@example.com";
const fixtureDirectory = process.env.VELORA_E2E_DIRECTORY;

test("CTMS lifecycle, authorization, unreadable documents, dossier, and audit trail", async ({ page }) => {
  test.setTimeout(180_000);
  if (!fixtureDirectory) throw new Error("The isolated E2E fixture directory was not provided.");

  await login(page, researcherAEmail);
  const trialAId = await createTrial(page, "E2E-CLOSURE-A-001", "Velora E2E Closure Trial A");
  const userA = (await (await page.request.get(apiURL(page, "/api/auth/me"))).json()).user;

  const siteResponse = await page.request.post(apiURL(page, `/api/trials/${trialAId}/sites`), { data: {
    site_code: "CLOSE-A-01", facility_name: "Synthetic Closure Site A", organization: "Velora E2E",
    city: "Test City", state: "Test State", investigator_name: "Synthetic Closure PI",
  } });
  expect(siteResponse.status()).toBe(201);
  const site = await siteResponse.json();
  const siteUpdate = await page.request.patch(apiURL(page, `/api/trials/${trialAId}/sites/${site.id}`), { data: { status: "Planning" } });
  expect(siteUpdate.status()).toBe(200);

  const investigator = await page.request.post(apiURL(page, `/api/trials/${trialAId}/investigators`), { data: {
    site_id: site.id, full_name: "Synthetic Closure Investigator", role: "Principal Investigator",
  } });
  expect(investigator.status()).toBe(201);
  const protocol = await page.request.post(apiURL(page, `/api/trials/${trialAId}/protocols`), { data: {
    version: "2.0", amendment_number: 0, primary_endpoints: "Synthetic lifecycle test endpoint.",
  } });
  expect(protocol.status()).toBe(201);

  const participantResponse = await page.request.post(apiURL(page, `/api/trials/${trialAId}/participants`), { data: {
    site_id: site.id, subject_id: "SYNTH-CLOSE-A-001", consent_obtained: true, consent_date: "2099-01-01",
    screening_status: "Eligible", study_status: "Enrolled",
  } });
  expect(participantResponse.status()).toBe(201);
  const participant = await participantResponse.json();
  const participantUpdate = await page.request.patch(apiURL(page, `/api/trials/${trialAId}/participants/${participant.id}`), { data: { study_status: "Active" } });
  expect(participantUpdate.status()).toBe(200);

  const visit = await page.request.post(apiURL(page, `/api/trials/${trialAId}/visits`), { data: {
    participant_id: participant.id, visit_name: "Synthetic closure baseline", planned_date: "2099-02-01",
  } });
  expect(visit.status()).toBe(201);
  const visitRecord = await visit.json();
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/visits/${visitRecord.id}`), { data: {
    status: "Completed", actual_date: "2099-02-01",
  } })).status()).toBe(200);

  const milestone = await page.request.post(apiURL(page, `/api/trials/${trialAId}/milestones`), { data: {
    title: "Synthetic closure milestone", target_date: "2099-03-01", status: "Planned",
  } });
  expect(milestone.status()).toBe(201);
  const milestoneRecord = await milestone.json();
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/milestones/${milestoneRecord.id}`), { data: {
    status: "Completed", completed_date: "2099-03-01",
  } })).status()).toBe(200);

  const deviation = await page.request.post(apiURL(page, `/api/trials/${trialAId}/deviations`), { data: {
    deviation_code: "SYNTH-CLOSE-DEV-01", category: "Synthetic test", severity: "Minor",
    description: "Synthetic deviation for lifecycle verification.", identified_date: "2099-03-02",
  } });
  expect(deviation.status()).toBe(201);
  const deviationRecord = await deviation.json();
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/deviations/${deviationRecord.id}`), { data: {
    status: "Under Review",
  } })).status()).toBe(200);
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/deviations/${deviationRecord.id}`), { data: {
    status: "Resolved", resolved_date: "2099-03-03", corrective_action: "Synthetic corrective action recorded.",
  } })).status()).toBe(200);

  const ethics = await page.request.post(apiURL(page, `/api/trials/${trialAId}/ethics-submissions`), { data: {
    committee_name: "Synthetic Closure IEC", submission_number: "SYNTH-CLOSE-IEC-01",
    submitted_date: "2099-03-04", status: "Draft",
  } });
  expect(ethics.status()).toBe(201);
  const ethicsRecord = await ethics.json();
  for (const update of [{ status: "Submitted" }, { status: "Under Review" }, { status: "Approved", approval_date: "2099-03-05" }]) {
    expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/ethics-submissions/${ethicsRecord.id}`), { data: update })).status()).toBe(200);
  }

  const regulatory = await page.request.post(apiURL(page, `/api/trials/${trialAId}/regulatory-submissions`), { data: {
    ctri_status: "Submitted", submission_date: "2099-03-06", ndct_compliance_status: "In Progress",
  } });
  expect(regulatory.status()).toBe(201);
  const regulatoryRecord = await regulatory.json();
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/regulatory-submissions/${regulatoryRecord.id}`), { data: {
    ctri_status: "Pending Verification", ndct_compliance_status: "Submitted",
  } })).status()).toBe(200);

  const safety = await page.request.post(apiURL(page, `/api/trials/${trialAId}/adverse-events`), { data: {
    participant_id: participant.id, ae_code: "SYNTH-CLOSE-AE-01", term: "Synthetic lifecycle event",
    onset_date: "2099-03-07", suspected_intervention: "Synthetic test intervention", is_serious: true,
    seriousness_criteria: "Synthetic seriousness criterion",
  } });
  expect(safety.status()).toBe(201);
  const safetyRecord = await safety.json();
  for (const update of [{ status: "Under Review" }, { status: "Follow-up Required" }, { status: "Resolved", resolution_date: "2099-03-08" }]) {
    expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/adverse-events/${safetyRecord.id}`), { data: update })).status()).toBe(200);
  }

  const documents = page.locator("section").filter({ has: page.getByRole("heading", { name: "Trial documents" }) });
  await documents.getByLabel("Document title").fill("Synthetic closure readable PDF");
  await documents.locator('input[type="file"]').setInputFiles(path.join(fixtureDirectory, "synthetic-trial-document.pdf"));
  const pdfUpload = page.waitForResponse(response => response.url().includes(`/api/trials/${trialAId}/documents`) && response.request().method() === "POST");
  await documents.getByRole("button", { name: "Upload document" }).click();
  const pdfResponse = await pdfUpload;
  expect(pdfResponse.status()).toBe(201);
  const pdfDocument = await pdfResponse.json();
  const pdfCard = page.locator("article").filter({ has: page.getByRole("heading", { name: "Synthetic closure readable PDF" }) });
  await expect(pdfCard).toContainText("Extraction: completed");

  await documents.getByLabel("Document title").fill("Synthetic closure unreadable image");
  await documents.locator('input[type="file"]').setInputFiles(path.join(fixtureDirectory, "synthetic-unreadable-fixture.png"));
  const unreadableUpload = page.waitForResponse(response => response.url().includes(`/api/trials/${trialAId}/documents`) && response.request().method() === "POST");
  await documents.getByRole("button", { name: "Upload document" }).click();
  const unreadableResponse = await unreadableUpload;
  expect(unreadableResponse.status()).toBe(201);
  const unreadableDocument = await unreadableResponse.json();
  const unreadableCard = page.locator("article").filter({ has: page.getByRole("heading", { name: "Synthetic closure unreadable image" }) });
  await expect(unreadableCard).toContainText("Extraction: failed");
  await expect(unreadableCard.getByRole("status")).toContainText("Unable to reliably read this document. Please upload a clearer image or PDF.");
  await expect(unreadableCard.getByLabel("Ask about this document")).toHaveCount(0);
  const rejectedQuestion = await page.request.post(apiURL(page, `/api/trials/${trialAId}/documents/${unreadableDocument.id}/questions`), { data: { question: "Summarize this document." } });
  expect(rejectedQuestion.status()).toBe(422);
  expect((await rejectedQuestion.json()).detail).toBe("Unable to reliably read this document. Please upload a clearer image or PDF.");

  const supportedAI = await page.request.post(apiURL(page, "/api/trials/research-ai"), { data: {
    trial_id: trialAId, question: "How many participants are enrolled?",
  } });
  expect(supportedAI.status()).toBe(200);
  expect((await supportedAI.json()).message).toContain("1 participants");
  const unsupportedAI = await page.request.post(apiURL(page, "/api/trials/research-ai"), { data: {
    trial_id: trialAId, question: "What color were the research monitor's shoes yesterday?",
  } });
  expect(unsupportedAI.status()).toBe(200);
  const unsupportedMessage = (await unsupportedAI.json()).message as string;
  expect(unsupportedMessage.toLowerCase()).toContain("not documented");
  expect(unsupportedMessage.toLowerCase()).toContain("no answer was generated");
  expect(unsupportedMessage.toLowerCase()).not.toContain("participants are enrolled");

  const auditEvents = readAuditEvents(trialAId);
  const expectedAudit = [
    ["CREATE_TRIAL", "ClinicalTrial", `E2E-CLOSURE-A-001`],
    ["CREATE", "ResearchSite", String(site.id)], ["UPDATE", "ResearchSite", String(site.id)],
    ["CREATE", "TrialInvestigator", String((await investigator.json()).id)],
    ["CREATE_VERSION", "TrialProtocol", String((await protocol.json()).id)],
    ["CREATE", "TrialParticipant", String(participant.id)], ["ENROLL", "TrialParticipant", String(participant.id)], ["UPDATE", "TrialParticipant", String(participant.id)],
    ["CREATE", "TrialVisit", String(visitRecord.id)], ["UPDATE", "TrialVisit", String(visitRecord.id)],
    ["CREATE", "TrialMilestone", String(milestoneRecord.id)], ["UPDATE", "TrialMilestone", String(milestoneRecord.id)],
    ["CREATE", "ProtocolDeviation", String(deviationRecord.id)], ["UPDATE", "ProtocolDeviation", String(deviationRecord.id)],
    ["CREATE", "EthicsSubmission", String(ethicsRecord.id)], ["UPDATE", "EthicsSubmission", String(ethicsRecord.id)],
    ["CREATE", "RegulatorySubmission", String(regulatoryRecord.id)], ["UPDATE", "RegulatorySubmission", String(regulatoryRecord.id)],
    ["CREATE", "AdverseEvent", String(safetyRecord.id)], ["UPDATE", "AdverseEvent", String(safetyRecord.id)],
    ["UPLOAD_TRIAL_DOCUMENT", "TrialDocument", String(pdfDocument.id)], ["UPLOAD_TRIAL_DOCUMENT", "TrialDocument", String(unreadableDocument.id)],
    ["RESEARCH_AI_QUERY", "ClinicalTrial", String(trialAId)],
  ];
  for (const [action, entityType, entityId] of expectedAudit) {
    const matching = auditEvents.filter(event => event.action === action && event.entity_type === entityType && event.entity_id === entityId && event.user_id === userA.id);
    expect(matching.length, `audit event ${action} ${entityType} ${entityId}`).toBeGreaterThan(0);
    expect(matching.every(event => event.trial_id === trialAId && Number.isFinite(Date.parse(event.created_at)))).toBe(true);
  }

  await page.reload();
  await expect(page.getByRole("heading", { name: "Velora E2E Closure Trial A" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Protocol history (1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sites (1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Investigators (1)" })).toBeVisible();
  await expect(page.getByText("SYNTH-CLOSE-A-001 · Eligible · Active", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "visits", exact: true }).click();
  await expect(page.getByText("Synthetic closure baseline · 2099-02-01 · Completed")).toBeVisible();
  await page.getByRole("button", { name: "milestones", exact: true }).click();
  await expect(page.getByText("Synthetic closure milestone · due 2099-03-01 · Completed")).toBeVisible();
  await expect(page.getByText("SYNTH-CLOSE-DEV-01 · Synthetic test · Resolved: Synthetic deviation for lifecycle verification.")).toBeVisible();
  await expect(page.getByText("Synthetic Closure IEC · SYNTH-CLOSE-IEC-01 · Approved (submitted 2099-03-04)")).toBeVisible();
  await expect(page.getByText("CTRI: Pending Verification · NDCT checklist: Submitted")).toBeVisible();
  await expect(page.getByText("SYNTH-CLOSE-AE-01 · Synthetic lifecycle event · Mild · Serious event · Resolved")).toBeVisible();
  await expect(pdfCard).toContainText("Extraction: completed");
  await expect(unreadableCard).toContainText("Extraction: failed");

  await logout(page);
  await login(page, researcherBEmail);
  const userB = (await (await page.request.get(apiURL(page, "/api/auth/me"))).json()).user;
  const trialBId = await createTrial(page, "E2E-CLOSURE-B-001", "Velora E2E Closure Trial B");
  expect((await page.request.get(apiURL(page, `/api/trials/${trialBId}`))).status()).toBe(200);
  expect((await page.request.get(apiURL(page, `/api/trials/${trialAId}`))).status()).toBe(403);
  expect((await page.request.get(apiURL(page, `/api/trials/${trialAId}/documents`))).status()).toBe(403);
  expect((await page.request.post(apiURL(page, `/api/trials/${trialAId}/documents/${pdfDocument.id}/questions`), { data: { question: "What marker is documented?" } })).status()).toBe(403);
  expect((await page.request.post(apiURL(page, "/api/trials/research-ai"), { data: {
    trial_id: trialAId, question: "How many participants are enrolled?",
  } })).status()).toBe(403);
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialAId}/participants/${participant.id}`), { data: { study_status: "Completed" } })).status()).toBe(403);
  const eventsAfterDeniedAccess = readAuditEvents(trialAId);
  expect(eventsAfterDeniedAccess.some(event => event.user_id === userB.id && event.action === "RESEARCH_AI_QUERY")).toBe(false);

  await logout(page);
  await login(page, researcherAEmail);
  expect((await page.request.get(apiURL(page, `/api/trials/${trialAId}/participants`))).status()).toBe(200);
  const persistedParticipant = await (await page.request.get(apiURL(page, `/api/trials/${trialAId}/participants`))).json();
  expect(persistedParticipant.find((record: { id: number }) => record.id === participant.id).study_status).toBe("Active");
  expect((await page.request.get(apiURL(page, `/api/trials/${trialBId}`))).status()).toBe(403);
});

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  const response = page.waitForResponse(item => item.url().endsWith("/api/auth/login") && item.request().method() === "POST");
  await page.getByRole("button", { name: "Sign in" }).click();
  expect((await response).status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard/);
}

async function logout(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
}

async function createTrial(page: Page, identifier: string, title: string): Promise<number> {
  await page.goto("/dashboard/research");
  await page.getByLabel("trial id").fill(identifier);
  await page.getByLabel("title").fill(title);
  await page.getByLabel("principal investigator").fill("Synthetic E2E Investigator");
  await page.getByLabel("objectives").fill("Synthetic isolated record for security and lifecycle verification.");
  const response = page.waitForResponse(item => item.url().endsWith("/api/trials") && item.request().method() === "POST");
  await page.getByRole("button", { name: "Create trial" }).click();
  expect((await response).status()).toBe(201);
  const link = page.locator("article").filter({ hasText: identifier }).getByRole("link", { name: "Open trial workspace" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  if (!href) throw new Error("The created trial workspace link was missing.");
  await page.goto(href);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  return Number(href.split("/").at(-1));
}

function readAuditEvents(trialId: number): AuditEvent[] {
  const script = path.join(process.cwd(), "e2e", "read-audit-events.py");
  const output = execFileSync(pythonExecutable, [script, String(trialId)], {
    cwd: backendDirectory,
    env: process.env,
    encoding: "utf8",
  });
  return JSON.parse(output) as AuditEvent[];
}

function apiURL(page: Page, requestPath: string) {
  return new URL(requestPath, page.url()).toString();
}

type AuditEvent = {
  trial_id: number;
  user_id: number;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
};
