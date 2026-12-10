import { expect, test } from "@playwright/test";

test("patient can use organ search and responsive dashboard navigation", async ({ page }) => {
  const user = {
    id: 9001,
    full_name: "Velora UI Patient",
    email: "velora.ui.patient@example.com",
    role: "PATIENT",
    is_active: true,
    is_verified: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
  let authenticated = false;
  await page.route("**/api/auth/me", route => route.fulfill(authenticated
    ? { status: 200, json: { user } }
    : { status: 401, json: { user: null, code: "NO_ACTIVE_SESSION" } }));
  await page.route("**/api/auth/login", route => {
    authenticated = true;
    return route.fulfill({
      status: 200,
      headers: { "Set-Cookie": "velora_access_token=ui-test-session; Path=/; SameSite=Lax" },
      json: { user },
    });
  });
  await page.route("**/api/medical-records/body-region/**", route =>
    route.fulfill({ status: 200, json: { records: [], documents: [], appointments: [] } }),
  );
  await page.goto("/login");
  await page.getByLabel("Email address").fill("velora.e2e.patient@example.com");
  await page.getByLabel("Password").fill("Velora-E2E-Only-Password-2046!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mental Wellness" })).toHaveAttribute("title", "Mental Wellness");

  await page.getByRole("searchbox", { name: "Search your body" }).fill("renal");
  await expect(page.getByRole("heading", { name: "Kidneys" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Kidneys", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("No relevant health records found.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("navigation", { name: "Dashboard navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Dashboard navigation" })).toBeHidden();
});
