import { describe, expect, it } from "vitest";

import { NetworkError, canRetryMethod, getRetryDelayMs, isRetryableError } from "../../lib/api";

describe("retry policy", () => {
  it("only permits safe read methods", () => {
    expect(canRetryMethod("GET")).toBe(true);
    expect(canRetryMethod("HEAD")).toBe(true);
    expect(canRetryMethod("POST")).toBe(false);
  });

  it("calculates a bounded exponential delay", () => {
    const delay = getRetryDelayMs(4, { initialDelayMs: 100, jitterRatio: 0, maxDelayMs: 500, maxRetries: 2 });
    expect(delay).toBe(500);
    expect(isRetryableError(new NetworkError())).toBe(true);
  });
});
