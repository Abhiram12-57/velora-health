import { API_CONFIG } from "./config";
import { APIError, NetworkError, TimeoutError, createHttpError } from "./errors";
import { canRetryMethod, getRetryDelayMs, isRetryableError, resolveRetryOptions, waitForRetry } from "./retry";
import type {
  HttpMethod,
  JsonObject,
  JsonValue,
  QueryParameterValue,
  QueryParameters,
  RequestBody,
  RequestOptions,
} from "./types";

interface RequestSignal {
  dispose: () => void;
  signal: AbortSignal;
  timedOut: () => boolean;
}

let authenticationRecoveryHandler: (() => Promise<boolean>) | undefined;

export function setAuthenticationRecoveryHandler(handler: (() => Promise<boolean>) | undefined): void {
  authenticationRecoveryHandler = handler;
}

function joinUrl(baseUrl: string, path: string): URL {
  const normalizedPath = path.replace(/^\/+/, "");
  return new URL(`${baseUrl}/${normalizedPath}`);
}

function createRequestId(): string {
  return crypto.randomUUID();
}

function serializeQueryValue(value: QueryParameterValue): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function appendQueryParameters(url: URL, query?: QueryParameters): void {
  if (!query) {
    return;
  }

  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined) {
      continue;
    }

    const values = Array.isArray(value) ? value : [value];

    for (const item of values) {
      url.searchParams.append(key, serializeQueryValue(item));
    }
  }
}

function isJsonBody(body: RequestBody): body is JsonObject | JsonValue[] {
  if (Array.isArray(body)) {
    return true;
  }

  if (typeof body !== "object" || body === null) {
    return false;
  }

  return !(
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    body instanceof Blob ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    (typeof ReadableStream !== "undefined" && body instanceof ReadableStream)
  );
}

function buildRequestBody(body: RequestBody | undefined, headers: Headers): BodyInit | undefined {
  if (body === undefined) {
    return undefined;
  }

  if (body instanceof FormData) {
    headers.delete("Content-Type");
    return body;
  }

  if (isJsonBody(body)) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", API_CONFIG.jsonContentType);
    }

    return JSON.stringify(body);
  }

  return body;
}

function createRequestSignal(externalSignal: AbortSignal | undefined, timeoutMs: number): RequestSignal {
  const controller = new AbortController();
  let didTimeOut = false;
  const abortFromExternalSignal = () => controller.abort(externalSignal?.reason);

  if (externalSignal?.aborted) {
    abortFromExternalSignal();
  } else {
    externalSignal?.addEventListener("abort", abortFromExternalSignal, { once: true });
  }

  const timeoutId = setTimeout(() => {
    didTimeOut = true;
    controller.abort();
  }, timeoutMs);

  return {
    dispose: () => {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener("abort", abortFromExternalSignal);
    },
    signal: controller.signal,
    timedOut: () => didTimeOut,
  };
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function isJsonContentType(contentType: string | null): boolean {
  return contentType?.toLowerCase().includes("application/json") ?? false;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  if (!isJsonContentType(response.headers.get("content-type"))) {
    return text;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch (cause) {
    throw new APIError({
      cause,
      code: "INVALID_JSON_RESPONSE",
      details: { responseText: text },
      message: "The service returned an invalid JSON response.",
      status: response.status,
    });
  }
}

async function executeRequest<TResponse, TBody>(
  path: string,
  options: RequestOptions<TBody>,
): Promise<TResponse> {
  const method = options.method ?? "GET";
  const url = joinUrl(API_CONFIG.baseUrl, path);
  appendQueryParameters(url, options.query);
  const headers = new Headers(API_CONFIG.defaultHeaders);

  new Headers(options.headers).forEach((value, key) => headers.set(key, value));
  if (!headers.has("X-Request-ID")) {
    headers.set("X-Request-ID", createRequestId());
  }

  const requestBody = buildRequestBody(options.body as RequestBody | undefined, headers);
  const requestSignal = createRequestSignal(options.signal, options.timeoutMs ?? API_CONFIG.timeoutMs);

  try {
    const response = await fetch(url, {
      body: requestBody,
      cache: options.cache,
      credentials: options.credentials ?? "include",
      headers,
      method,
      signal: requestSignal.signal,
    });
    const payload = await parseResponseBody(response);

    if (!response.ok) {
      throw createHttpError(response.status, payload);
    }

    return payload as TResponse;
  } catch (error) {
    if (requestSignal.timedOut()) {
      throw new TimeoutError(options.timeoutMs ?? API_CONFIG.timeoutMs, error);
    }

    if (isAbortError(error)) {
      throw new APIError({
        cause: error,
        code: "REQUEST_CANCELLED",
        message: "The request was cancelled.",
        status: 0,
      });
    }

    if (error instanceof APIError) {
      throw error;
    }

    throw new NetworkError(error);
  } finally {
    requestSignal.dispose();
  }
}

export async function request<TResponse, TBody = never>(
  path: string,
  options: RequestOptions<TBody> = {},
): Promise<TResponse> {
  const method: HttpMethod = options.method ?? "GET";
  const retryOptions = resolveRetryOptions(options.retry);
  const retryCount = canRetryMethod(method) && retryOptions ? retryOptions.maxRetries : 0;
  let attempt = 0;
  let recoveredAuthentication = false;

  while (true) {
    try {
      return await executeRequest<TResponse, TBody>(path, { ...options, method });
    } catch (error) {
      if (
        error instanceof APIError &&
        error.status === 401 &&
        error.code !== "NO_ACTIVE_SESSION" &&
        !options.skipAuthRecovery &&
        !recoveredAuthentication &&
        authenticationRecoveryHandler
      ) {
        recoveredAuthentication = true;
        if (await authenticationRecoveryHandler()) {
          continue;
        }
      }
      if (attempt >= retryCount || !isRetryableError(error) || !retryOptions) {
        throw error;
      }

      const delayMs = getRetryDelayMs(attempt, retryOptions);
      attempt += 1;
      await waitForRetry(delayMs, options.signal);
    }
  }
}
