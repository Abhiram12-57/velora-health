import { expect, test } from "@playwright/test";

const email = process.env.VELORA_AUTH_TEST_EMAIL;
const password = process.env.VELORA_AUTH_TEST_PASSWORD;

function credentials() {
  if (!email || !password) throw new Error("Synthetic auth E2E credentials were not configured.");
  return { email, password };
}

async function submitLogin(page: import("@playwright/test").Page, address: string, secret: string) {
  await page.getByLabel("Email address").fill(address);
  await page.getByLabel("Password").fill(secret);
  const response = page.waitForResponse(candidate =>
    candidate.url().endsWith("/api/auth/login") && candidate.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  return response;
}

test("synthetic patient authenticates, persists on refresh, accesses protected pages, and logs out", async ({ page }) => {
  const user = credentials();
  await page.goto("/login");
  const loginResponse = await submitLogin(page, user.email, user.password);
  expect(loginResponse.status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard/);

  const me = await page.request.get(new URL("/api/auth/me", page.url()).toString());
  expect(me.status()).toBe(200);
  expect((await me.json()).user.email).toBe(user.email);
  const cookies = await page.context().cookies();
  expect(cookies.find(cookie => cookie.name === "velora_access_token")?.httpOnly).toBe(true);
  expect(cookies.find(cookie => cookie.name === "velora_refresh_token")?.httpOnly).toBe(true);

  await page.reload();
  await expect(page).toHaveURL(/\/dashboard/);
  expect((await page.request.get(new URL("/api/auth/me", page.url()).toString())).status()).toBe(200);
  await page.goto("/dashboard/profile");
  await expect(page).toHaveURL(/\/dashboard\/profile/);

  await page.getByRole("banner").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  expect((await page.request.get(new URL("/api/auth/me", page.url()).toString())).status()).toBe(401);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("wrong password and unknown account do not authenticate", async ({ page }) => {
  const user = credentials();
  await page.goto("/login");
  const wrongPassword = await submitLogin(page, user.email, `${user.password}wrong`);
  expect(wrongPassword.status()).toBe(401);
  await expect(page.locator('p[role="alert"]')).toContainText(/invalid email or password/i);
  await expect(page).toHaveURL(/\/login/);
  expect((await page.request.get(new URL("/api/auth/me", page.url()).toString())).status()).toBe(401);

  await page.getByLabel("Email address").fill("unknown.synthetic.patient@example.com");
  await page.getByLabel("Password").fill(user.password);
  const unknown = page.waitForResponse(candidate =>
    candidate.url().endsWith("/api/auth/login") && candidate.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  expect((await unknown).status()).toBe(401);
  await expect(page.locator('p[role="alert"]')).toContainText(/invalid email or password/i);
  expect((await page.request.get(new URL("/api/auth/me", page.url()).toString())).status()).toBe(401);
});

test("backend unavailable is shown as a clean login error", async ({ page }) => {
  const user = credentials();
  await page.goto("/login");
  const response = await submitLogin(page, user.email, user.password);
  expect(response.status()).toBe(502);
  await expect(page.locator('p[role="alert"]')).toContainText(/authentication service is unavailable/i);
  await expect(page).toHaveURL(/\/login/);
  expect((await page.request.get(new URL("/api/auth/me", page.url()).toString())).status()).toBe(401);
});
