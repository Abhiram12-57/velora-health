import { expect, test } from "@playwright/test";

const email = "velora.e2e.smoke.patient@example.com";
const password = "Velora-E2E-Only-Password-2046!";

test("minimal authenticated browser smoke: registration, profile, login, logout, and route protection", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Velora E2E Patient");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  const registration = page.waitForResponse(response =>
    response.url().endsWith("/api/auth/register") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Create account" }).click();
  expect((await registration).status()).toBe(201);
  await expect(page).toHaveURL(/\/dashboard/);

  const sessionBeforeProfile = await page.request.get(apiURL(page, "/api/auth/me"));
  expect(sessionBeforeProfile.status()).toBe(200);
  const user = (await sessionBeforeProfile.json()).user;
  expect(user.email).toBe(email);
  expect(user.role).toBe("PATIENT");
  expect(user.patient_profile).toBeNull();
  const cookies = await page.context().cookies();
  expect(cookies.find(cookie => cookie.name === "velora_access_token")?.httpOnly).toBe(true);
  expect(cookies.find(cookie => cookie.name === "velora_refresh_token")?.httpOnly).toBe(true);

  await page.goto("/dashboard/profile");
  await page.getByRole("button", { name: "Edit Profile", exact: true }).click();
  await page.getByLabel("Phone Number").fill("+1 555 123 4567");
  await page.getByLabel("Date of Birth").fill("1992-04-12");
  const profileCreate = page.waitForResponse(response =>
    response.url().endsWith("/api/patients") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Save Clinical Profile" }).click();
  expect((await profileCreate).status()).toBe(201);
  const profile = await page.request.get(apiURL(page, "/api/patients/me"));
  expect(profile.status()).toBe(200);
  expect((await profile.json()).user_id).toBe(user.id);

  await page.getByRole("banner").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  expect((await page.request.get(apiURL(page, "/api/auth/me"))).status()).toBe(401);

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  const login = page.waitForResponse(response =>
    response.url().endsWith("/api/auth/login") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  expect((await login).status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard/);
  expect((await page.request.get(apiURL(page, "/api/auth/me"))).status()).toBe(200);

  await page.getByRole("banner").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

function apiURL(page: import("@playwright/test").Page, path: string) {
  return new URL(path, page.url()).toString();
}
