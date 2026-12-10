import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { fetchAuthenticatedUser, getBackendApiUrl, setAuthCookies } = vi.hoisted(() => ({
  fetchAuthenticatedUser: vi.fn(),
  getBackendApiUrl: vi.fn(() => "http://127.0.0.1:8000"),
  setAuthCookies: vi.fn(),
}));

vi.mock("@/lib/auth/bff", () => ({
  fetchAuthenticatedUser,
  getBackendApiUrl,
  isBackendTokenPair: vi.fn(),
}));

vi.mock("@/lib/auth/cookies", () => ({
  setAuthCookies,
}));

import { POST } from "@/app/api/auth/login/route";

describe("POST /api/auth/login", () => {
  const originalFetch = globalThis.fetch;
  let errorLog: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    errorLog.mockRestore();
  });

  it("returns a safe 502 when FastAPI cannot be reached", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    const request = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "probe@example.com", password: "not-a-real-password" }),
    });

    const response = await POST(request);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      code: "BACKEND_UNAVAILABLE",
      message: "The authentication service is unavailable. Please try again.",
    });
    expect(fetchAuthenticatedUser).not.toHaveBeenCalled();
    expect(setAuthCookies).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith("[Auth BFF] Backend login request failed (TypeError).");
  });
});
