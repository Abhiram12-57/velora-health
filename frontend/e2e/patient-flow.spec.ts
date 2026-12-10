import { test, expect } from "@playwright/test";

const email = "velora.e2e.patient@example.com";
const password = "Velora-E2E-Only-Password-2046!";

test.describe.serial("patient authenticated browser flow", () => {
  test("registers a patient and completes the existing profile onboarding flow", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Velora E2E Patient");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    const meBeforeProfile = await page.request.get(apiURL(page, "/api/auth/me"));
    expect(meBeforeProfile.status()).toBe(200);
    const user = (await meBeforeProfile.json()).user;
    expect(user.role).toBe("PATIENT");
    expect(user.patient_profile).toBeNull();
    const cookies = await page.context().cookies();
    expect(cookies.find(cookie => cookie.name === "velora_access_token")?.httpOnly).toBe(true);
    expect(cookies.find(cookie => cookie.name === "velora_refresh_token")?.httpOnly).toBe(true);

    const missingProfile = await page.request.get(apiURL(page, "/api/patients/me"));
    expect(missingProfile.status()).toBe(404);

    await page.goto("/dashboard/profile");
    await page.getByRole("button", { name: "Edit Profile", exact: true }).click();
    await page.getByLabel("Phone Number").fill("+1 555 123 4567");
    await page.getByLabel("Date of Birth").fill("1992-04-12");

    const createProfile = page.waitForResponse(response =>
      response.url().endsWith("/api/patients") && response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Save Clinical Profile" }).click();
    expect((await createProfile).status()).toBe(201);

    const profile = await page.request.get(apiURL(page, "/api/patients/me"));
    expect(profile.status()).toBe(200);
    expect((await profile.json()).user_id).toBe(user.id);
  });

  test("logs in an existing patient, refreshes the session, logs out, and protects routes", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    const me = await page.request.get(apiURL(page, "/api/auth/me"));
    expect(me.status()).toBe(200);
    expect((await me.json()).user.email).toBe(email);

    const refresh = await page.request.post(apiURL(page, "/api/auth/refresh"));
    expect(refresh.status()).toBe(200);
    expect((await page.request.get(apiURL(page, "/api/auth/me"))).status()).toBe(200);

    await page.getByRole("banner").getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    expect((await page.request.get(apiURL(page, "/api/auth/me"))).status()).toBe(401);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("loads the patient dashboard and medical-record empty state", async ({ page }) => {
    await login(page);
    await page.goto("/dashboard/patient");
    await expect(page.getByRole("main").getByRole("heading", { name: "Patient Dashboard", level: 1 })).toBeVisible();
    await expect(page.getByText("Patient Profile Setup Required")).toHaveCount(0);
    expect((await page.request.get(apiURL(page, "/api/patients/me"))).status()).toBe(200);

    await page.goto("/dashboard/medical-records");
    await expect(page.getByText("No medical records yet", { exact: true })).toBeVisible();
  });

  test("completes normal and safety-triggering assessments and verifies saved results and trends", async ({ page }) => {
    await login(page);
    await page.goto("/dashboard/mental-wellness");
    await page.getByRole("checkbox").check();

    const questionRequest = page.waitForResponse(response => response.url().endsWith("/api/assessments/questions"));
    await page.getByRole("button", { name: "Start assessment" }).click();
    expect((await questionRequest).status()).toBe(200);
    await answerAssessment(page, false);

    const normalSubmit = page.waitForResponse(response => response.url().endsWith("/api/assessments/submit"));
    await page.getByRole("button", { name: "Submit responses" }).click();
    const normalResponse = await normalSubmit;
    expect(normalResponse.status()).toBe(201);
    const normalResult = await normalResponse.json();
    expect(normalResult.total_score).toBe(0);
    expect(normalResult.high_risk_flag).toBe(false);
    await expect(page.getByText("Screening result")).toBeVisible();

    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.locator("svg[role=img]")).toBeVisible();
    await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(1);

    await page.getByRole("button", { name: "Start assessment" }).click();
    await answerAssessment(page, true);
    const safetySubmit = page.waitForResponse(response => response.url().endsWith("/api/assessments/submit"));
    await page.getByRole("button", { name: "Submit responses" }).click();
    const safetyResponse = await safetySubmit;
    expect(safetyResponse.status()).toBe(201);
    const safetyResult = await safetyResponse.json();
    expect(safetyResult.high_risk_flag).toBe(true);
    expect(safetyResult.crisis_support_recommended).toBe(true);
    const safetyAlert = page.getByRole("alert").filter({ hasText: "Immediate support may help" });
    await expect(safetyAlert).toContainText("Immediate support may help");
    await expect(safetyAlert).toContainText("14416");

    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.locator("svg[role=img]")).toBeVisible();
    await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(2);
  });
});

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

function apiURL(page: import("@playwright/test").Page, path: string) {
  return new URL(path, page.url()).toString();
}

async function answerAssessment(page: import("@playwright/test").Page, safety: boolean) {
  await expect(page.locator('input[type="radio"]').first()).toBeVisible();
  const names = await page.locator('input[type="radio"]').evaluateAll(inputs =>
    [...new Set(inputs.map(input => (input as HTMLInputElement).name))],
  );
  expect(names.length).toBe(11);

  for (const name of names) {
    const options = page.locator(`input[type="radio"][name="${name}"]`);
    await options.nth(name === "trm_safety" && safety ? 2 : 0).check();
  }
}
