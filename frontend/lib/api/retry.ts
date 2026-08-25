import { API_CONFIG } from "./config";
import { APIError, NetworkError, RateLimitError, ServerError, TimeoutError } from "./errors";
import type { HttpMethod, RetryOptions } from "./types";

const RETRYABLE_METHODS = new Set<HttpMethod>(["GET", "HEAD"]);

export function canRetryMethod(method: HttpMethod): boolean {
  return RETRYABLE_METHODS.has(method);
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof NetworkError || error instanceof TimeoutError || error instanceof RateLimitError) {
    return true;
  }

  return error instanceof ServerError && error.status >= 500;
}

export function resolveRetryOptions(options?: RetryOptions | false): Required<RetryOptions> | false {
  if (options === false) {
    return false;
  }

  return {
    ...API_CONFIG.retry,
    ...options,
  };
}

export function getRetryDelayMs(attempt: number, options: Required<RetryOptions>): number {
  const exponentialDelay = Math.min(
    options.initialDelayMs * 2 ** attempt,
    options.maxDelayMs,
  );
  const jitterRange = exponentialDelay * options.jitterRatio;
  const jitter = (Math.random() * 2 - 1) * jitterRange;

  return Math.max(0, Math.round(exponentialDelay + jitter));
}

export function waitForRetry(delayMs: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new APIError({
          cause: signal.reason,
          code: "REQUEST_CANCELLED",
          message: "The request was cancelled.",
          status: 0,
        }),
      );
      return;
    }

    const timeoutId = setTimeout(resolve, delayMs);

    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timeoutId);
        reject(
          new APIError({
            cause: signal.reason,
            code: "REQUEST_CANCELLED",
            message: "The request was cancelled.",
            status: 0,
          }),
        );
      },
      { once: true },
    );
  });
}
