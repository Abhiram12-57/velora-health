import { afterEach, describe, expect, it, vi } from "vitest";

import { APIError, NetworkError, get, post, request, upload } from "../../lib/api";

const fetchMock = vi.fn();

describe("request", () => {
  afterEach(() => vi.restoreAllMocks());

  it("serializes query parameters and preserves a supplied request ID", async () => {
    vi.stubGlobal("fetch", fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json" } })));
    await get<{ ok: boolean }>("records", { headers: { "X-Request-ID": "trace-id" }, query: { active: true, id: [1, 2] } });
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.searchParams.getAll("id")).toEqual(["1", "2"]);
    expect(url.searchParams.get("active")).toBe("true");
    expect(new Headers(init.headers).get("X-Request-ID")).toBe("trace-id");
  });

  it("handles empty responses, multipart uploads, and invalid JSON", async () => {
    vi.stubGlobal("fetch", fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(new Response("broken", { headers: { "content-type": "application/json" } })));
    await expect(request<void>("records", { method: "DELETE" })).resolves.toBeUndefined();
    await expect(post("records", { name: "Velora" })).rejects.toMatchObject({ code: "INVALID_JSON_RESPONSE" });
    vi.stubGlobal("fetch", fetchMock.mockResolvedValue(new Response("{}", { headers: { "content-type": "application/json" } })));
    await upload("documents", new FormData());
    expect(new Headers((fetchMock.mock.calls.at(-1) as [URL, RequestInit])[1].headers).has("Content-Type")).toBe(false);
  });

  it("normalizes cancellation and network failures", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(get("records", { signal: controller.signal })).rejects.toBeInstanceOf(APIError);
    vi.stubGlobal("fetch", fetchMock.mockRejectedValue(new TypeError("offline")));
    await expect(get("records", { retry: false })).rejects.toBeInstanceOf(NetworkError);
  });
});
