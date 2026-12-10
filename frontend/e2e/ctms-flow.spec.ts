import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const password = "Velora-E2E-Only-Password-2046!";
const adminEmail = "velora.e2e.admin@example.com";
const researcherAEmail = "velora.e2e.researcher-a@example.com";
const researcherBEmail = "velora.e2e.researcher-b@example.com";

test("authenticated CTMS workflow, trial scoping, and document access", async ({ page }) => {
  test.setTimeout(180_000);
  await login(page, adminEmail);
  const adminTrialId = await createTrialFromDashboard(page, "E2E-ADMIN-PRIVATE-001", "Velora E2E Admin Private Trial");
  await expect(page.getByRole("heading", { name: "Protocol versions" })).toBeVisible();

  const demoResponse = await page.request.post(apiURL(page, "/api/trials"), { data: {
    trial_id: "E2E-DEMO-001", title: "Velora E2E Synthetic Demo Trial", objectives: "Synthetic E2E access-control record.",
    principal_investigator: "Synthetic Test Investigator", is_demo: true,
  } });
  expect(demoResponse.status()).toBe(201);
  expect((await demoResponse.json()).is_demo).toBe(true);

  await logout(page);
  await login(page, researcherAEmail);
  await page.goto(`/dashboard/research/trials/${adminTrialId}`);
  await expect(page.getByText("You do not have access to this trial.", { exact: true })).toBeVisible();
  expect((await page.request.get(apiURL(page, `/api/trials/${adminTrialId}`))).status()).toBe(403);

  const deniedDemo = await page.request.post(apiURL(page, "/api/trials"), { data: {
    trial_id: "E2E-RESEARCHER-DEMO-001", title: "Synthetic forbidden demo trial", objectives: "Authorization check only.",
    principal_investigator: "Synthetic Test Investigator", is_demo: true,
  } });
  expect(deniedDemo.status()).toBe(403);

  const trialId = await createTrialFromDashboard(page, "E2E-RESEARCHER-A-001", "Velora E2E Researcher A Trial");
  await expect(page.getByRole("heading", { name: "Velora E2E Researcher A Trial" })).toBeVisible();

  const siteForm = formFor(page, "Add research site");
  await siteForm.getByLabel("site code").fill("E2E-SITE-01");
  await siteForm.getByLabel("facility name").fill("Synthetic E2E Research Site");
  await siteForm.getByLabel("organization").fill("Velora E2E Test Organization");
  await siteForm.getByLabel("city").fill("Test City");
  await siteForm.getByLabel("state").fill("Test State");
  await siteForm.getByLabel("investigator name").fill("Synthetic Site PI");
  await siteForm.getByLabel("Target participants").fill("4");
  await siteForm.getByRole("button", { name: "Create site" }).click();
  await expect(page.getByText("Record saved to this trial.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sites (1)" })).toBeVisible();
  const siteId = (await (await page.request.get(apiURL(page, `/api/trials/${trialId}`))).json()).sites[0].id as number;

  const investigatorForm = formFor(page, "Add investigator");
  await investigatorForm.getByLabel("Research site").selectOption(String(siteId));
  await investigatorForm.getByLabel("full name").fill("Synthetic E2E Investigator");
  await investigatorForm.getByLabel("role").fill("Principal Investigator");
  await investigatorForm.getByLabel("qualification").fill("Synthetic test qualification");
  await investigatorForm.getByRole("button", { name: "Create investigator" }).click();
  await expect(page.getByText("Synthetic E2E Investigator · Principal Investigator · site")).toBeVisible();

  const protocolForm = formFor(page, "Add protocol version");
  await protocolForm.getByLabel("Version").fill("1.0");
  await protocolForm.getByLabel("Amendment number").fill("0");
  await protocolForm.getByLabel("Primary endpoints").fill("Synthetic E2E endpoint marker only.");
  await protocolForm.getByRole("button", { name: "Add version" }).click();
  await expect(page.getByText("v1.0 · amendment 0 · Not submitted")).toBeVisible();
  const duplicateProtocol = await page.request.post(apiURL(page, `/api/trials/${trialId}/protocols`), { data: {
    version: "1.0", amendment_number: 0, primary_endpoints: "Synthetic duplicate check.",
  } });
  expect(duplicateProtocol.status()).toBe(409);

  await page.getByRole("button", { name: "participants", exact: true }).click();
  const missingConsent = await page.request.post(apiURL(page, `/api/trials/${trialId}/participants`), { data: {
    site_id: siteId, subject_id: "SYNTH-E2E-001", consent_obtained: false,
  } });
  expect(missingConsent.status()).toBe(422);
  const participantForm = page.locator("form").filter({ has: page.getByRole("heading", { name: "Enroll eligible participant" }) });
  await participantForm.getByLabel("Research site").selectOption(String(siteId));
  await participantForm.getByPlaceholder("Pseudonymous subject ID").fill("SYNTH-E2E-001");
  await participantForm.getByRole("checkbox", { name: "Documented informed consent has been obtained" }).check();
  await participantForm.getByLabel("Consent date").fill("2099-01-01");
  await participantForm.getByRole("button", { name: "Record consent and enroll" }).click();
  await expect(page.getByText("SYNTH-E2E-001 · Eligible · Enrolled")).toBeVisible();
  const participants = await (await page.request.get(apiURL(page, `/api/trials/${trialId}/participants`))).json();
  expect(participants).toHaveLength(1);
  const participantId = participants[0].id as number;
  const duplicateParticipant = await page.request.post(apiURL(page, `/api/trials/${trialId}/participants`), { data: {
    site_id: siteId, subject_id: "SYNTH-E2E-001", consent_obtained: true, consent_date: "2099-01-01",
    screening_status: "Eligible", study_status: "Enrolled",
  } });
  expect(duplicateParticipant.status()).toBe(409);

  await page.getByRole("button", { name: "visits", exact: true }).click();
  const visitForm = page.locator("form").filter({ has: page.getByRole("heading", { name: "Schedule visit" }) });
  await visitForm.getByPlaceholder("Visit name").fill("Synthetic baseline visit");
  await visitForm.locator('input[type="date"]').fill("2099-02-01");
  await visitForm.getByRole("button", { name: "Schedule visit" }).click();
  await expect(page.getByText("Synthetic baseline visit · 2099-02-01 · Scheduled")).toBeVisible();
  await page.getByLabel("Update Synthetic baseline visit status").selectOption("Completed");
  await expect(page.getByText("Synthetic baseline visit · 2099-02-01 · Completed")).toBeVisible();

  await page.getByRole("button", { name: "milestones", exact: true }).click();
  const milestoneForm = page.locator("form").filter({ has: page.getByRole("heading", { name: "Add milestone" }) });
  await milestoneForm.getByPlaceholder("Milestone").fill("Synthetic E2E milestone");
  await milestoneForm.locator('input[type="date"]').fill("2099-03-01");
  await milestoneForm.getByRole("button", { name: "Save milestone" }).click();
  await expect(page.getByText("Synthetic E2E milestone · due 2099-03-01 · Planned")).toBeVisible();
  await page.getByLabel("Update Synthetic E2E milestone status").selectOption("Completed");
  await expect(page.getByText("Synthetic E2E milestone · due 2099-03-01 · Completed")).toBeVisible();

  const deviationForm = formFor(page, "Log protocol deviation");
  await deviationForm.getByLabel("Deviation code").fill("SYNTH-E2E-DEV-01");
  await deviationForm.getByLabel("Category").fill("Synthetic test category");
  await deviationForm.getByLabel("Severity").fill("Minor");
  await deviationForm.getByLabel("Description").fill("Synthetic E2E deviation record.");
  await deviationForm.getByLabel("Identified date").fill("2099-03-02");
  await deviationForm.getByRole("button", { name: "Create deviation" }).click();
  await expect(page.getByText("SYNTH-E2E-DEV-01 · Synthetic test category · Open: Synthetic E2E deviation record.")).toBeVisible();

  const ethicsForm = formFor(page, "Record ethics submission");
  await ethicsForm.getByLabel("Committee name").fill("Synthetic E2E Ethics Committee");
  await ethicsForm.getByLabel("Submission number").fill("SYNTH-E2E-IEC-01");
  await ethicsForm.getByLabel("Submitted date").fill("2099-03-03");
  await ethicsForm.getByRole("button", { name: "Record ethics submission" }).click();
  await expect(page.getByText("Synthetic E2E Ethics Committee · SYNTH-E2E-IEC-01 · Draft")).toBeVisible();

  const regulatoryForm = formFor(page, "Record regulatory tracking");
  await regulatoryForm.getByLabel("CTRI status").selectOption("Submitted");
  await regulatoryForm.getByLabel("submission date (optional)").fill("2099-03-04");
  await regulatoryForm.getByLabel("NDCT tracking status").selectOption("In Progress");
  await regulatoryForm.getByRole("button", { name: "Save regulatory record" }).click();
  await expect(page.getByText("CTRI Submitted · NDCT In Progress")).toBeVisible();

  const safetyForm = formFor(page, "Report adverse event / SAE");
  await safetyForm.getByLabel("Participant").selectOption(String(participantId));
  await safetyForm.getByLabel("Event code").fill("SYNTH-E2E-AE-01");
  await safetyForm.getByLabel("Event term").fill("Synthetic E2E safety event");
  await safetyForm.getByLabel("Onset date").fill("2099-03-05");
  await safetyForm.getByLabel("Suspected intervention").fill("Synthetic test intervention");
  await safetyForm.getByRole("checkbox", { name: "Serious adverse event" }).check();
  await safetyForm.getByLabel("Seriousness criteria").fill("Synthetic seriousness criterion");
  await safetyForm.getByRole("button", { name: "Create safety report" }).click();
  await expect(page.getByText("SYNTH-E2E-AE-01 · Synthetic E2E safety event · Mild · Serious event · Open")).toBeVisible();

  const fixtureDirectory = process.env.VELORA_E2E_DIRECTORY;
  if (!fixtureDirectory) throw new Error("The isolated E2E fixture directory was not provided.");
  const documentsSection = page.locator("section").filter({ has: page.getByRole("heading", { name: "Trial documents" }) });
  await documentsSection.getByLabel("Document title").fill("Synthetic E2E protocol text");
  await documentsSection.locator('input[type="file"]').setInputFiles(path.join(fixtureDirectory, "synthetic-trial-document.pdf"));
  await documentsSection.getByRole("button", { name: "Upload document" }).click();
  const documentCard = page.locator("article").filter({ has: page.getByRole("heading", { name: "Synthetic E2E protocol text" }) });
  await expect(documentCard).toContainText("Extraction: completed");
  await documentCard.getByLabel("Ask about this document").fill("What marker is documented?");
  const documentQuestion = page.waitForResponse(response => response.url().includes("/documents/") && response.url().endsWith("/questions"));
  await documentCard.getByRole("button", { name: "Ask from document" }).click();
  const documentAnswer = await documentQuestion;
  expect(documentAnswer.status()).toBe(200);
  expect((await documentAnswer.json()).source).toBe("authorized_trial_document_text");
  await expect(documentCard.getByRole("status")).toContainText("SAMPLE-CODE-ALPHA");

  const ocrTitle = "Synthetic E2E JPG OCR fixture";
  await documentsSection.getByLabel("Document title").fill(ocrTitle);
  await documentsSection.locator('input[type="file"]').setInputFiles(path.join(fixtureDirectory, "synthetic-ocr-fixture.jpg"));
  await documentsSection.getByRole("button", { name: "Upload document" }).click();
  const ocrCard = page.locator("article").filter({ has: page.getByRole("heading", { name: ocrTitle }) });
  await expect(ocrCard).toContainText("Extraction: completed", { timeout: 30_000 });

  const aiPanel = page.locator("section").filter({ has: page.getByRole("heading", { name: "Trial Research AI" }) });
  await aiPanel.getByLabel("Ask about this trial").fill("How many participants are enrolled?");
  const researchAI = page.waitForResponse(response => response.url().endsWith("/api/trials/research-ai"));
  await aiPanel.getByRole("button", { name: "Ask Research AI" }).click();
  const aiResponse = await researchAI;
  expect(aiResponse.status()).toBe(200);
  const aiBody = await aiResponse.json();
  expect(aiBody.source).toBe("velora_ctms_knowledge");
  expect(aiBody.message).toContain("1");
  await expect(aiPanel.getByText(/Source: velora_ctms_knowledge/)).toBeVisible();

  await expect(page.getByRole("heading", { name: "Protocol versions" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ethics tracking" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Regulatory tracking", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Protocol deviations" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Safety reports" })).toBeVisible();

  const privateDocuments = await (await page.request.get(apiURL(page, `/api/trials/${trialId}/documents`))).json();
  const documentId = privateDocuments.find((item: { title: string }) => item.title === "Synthetic E2E protocol text").id as number;
  await logout(page);
  await login(page, researcherBEmail);
  await page.goto(`/dashboard/research/trials/${trialId}`);
  await expect(page.getByText("You do not have access to this trial.", { exact: true })).toBeVisible();
  expect((await page.request.get(apiURL(page, `/api/trials/${trialId}/documents`))).status()).toBe(403);
  expect((await page.request.post(apiURL(page, `/api/trials/${trialId}/documents/${documentId}/questions`), { data: { question: "What marker is documented?" } })).status()).toBe(403);
  expect((await page.request.patch(apiURL(page, `/api/trials/${trialId}/sites/${siteId}`), { data: { status: "Inactive" } })).status()).toBe(403);
  expect((await page.request.post(apiURL(page, `/api/trials/${trialId}/investigators`), { data: {
    site_id: siteId, full_name: "Unauthorized E2E Investigator", role: "Sub-investigator",
  } })).status()).toBe(403);
});

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  const response = page.waitForResponse(item => item.url().endsWith("/api/auth/login") && item.request().method() === "POST");
  await page.getByRole("button", { name: "Sign in" }).click();
  expect((await response).status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard/);
  expect((await page.request.get(apiURL(page, "/api/auth/me"))).status()).toBe(200);
}

async function logout(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
}

async function createTrialFromDashboard(page: Page, identifier: string, title: string): Promise<number> {
  await page.goto("/dashboard/research");
  await page.getByLabel("trial id").fill(identifier);
  await page.getByLabel("title").fill(title);
  await page.getByLabel("principal investigator").fill("Synthetic E2E Investigator");
  await page.getByLabel("objectives").fill("Synthetic test record for authenticated E2E coverage.");
  const response = page.waitForResponse(item => item.url().endsWith("/api/trials") && item.request().method() === "POST");
  await page.getByRole("button", { name: "Create trial" }).click();
  expect((await response).status()).toBe(201);
  const trialCard = page.locator("article").filter({ hasText: identifier });
  const workspaceLink = trialCard.getByRole("link", { name: "Open trial workspace" });
  await expect(workspaceLink).toBeVisible();
  const workspaceUrl = await workspaceLink.getAttribute("href");
  if (!workspaceUrl) throw new Error("The created trial workspace link was missing.");
  await page.goto(workspaceUrl);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  return Number(workspaceUrl.split("/").at(-1));
}

function formFor(page: Page, heading: string) {
  return page.locator("form").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
}

function apiURL(page: Page, requestPath: string) {
  return new URL(requestPath, page.url()).toString();
}
