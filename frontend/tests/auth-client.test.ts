import { afterEach, describe, expect, it, vi } from "vitest";

import { login, register } from "@/lib/auth/client";

const fetchMock = vi.fn();

describe("authentication client", () => {
  afterEach(() => {
    fetchMock.mockReset();
    vi.restoreAllMocks();
  });

  it("submits registration details to the BFF", async () => {
    vi.stubGlobal("fetch", fetchMock.mockResolvedValue(new Response(JSON.stringify({ user: null }), { status: 201, headers: { "content-type": "application/json" } })));

    await register({ full_name: "Velora Patient", email: "patient@example.com", password: "Velora@123" });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/auth/register");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ full_name: "Velora Patient", email: "patient@example.com", password: "Velora@123" }));
  });

  it("submits login credentials to the BFF", async () => {
    vi.stubGlobal("fetch", fetchMock.mockResolvedValue(new Response(JSON.stringify({ user: null }), { headers: { "content-type": "application/json" } })));

    await login({ email: "patient@example.com", password: "Velora@123" });

    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.pathname).toBe("/api/auth/login");
    expect(init.body).toBe(JSON.stringify({ email: "patient@example.com", password: "Velora@123" }));
  });
});
