import type { ApiErrorResponse } from "./types";

export interface ApiErrorOptions {
  cause?: unknown;
  code: string;
  details?: unknown;
  message: string;
  status: number;
}

export class APIError extends Error {
  readonly code: string;
  readonly details?: unknown;
  readonly originalCause?: unknown;
  readonly status: number;

  constructor({ cause, code, details, message, status }: ApiErrorOptions) {
    super(message);
    this.name = "APIError";
    this.code = code;
    this.details = details;
    this.originalCause = cause;
    this.status = status;
  }

  toResponse(): ApiErrorResponse {
    return {
      code: this.code,
      details: this.details,
      message: this.message,
      status: this.status,
    };
  }
}

export class NetworkError extends APIError {
  constructor(cause?: unknown) {
    super({
      cause,
      code: "NETWORK_ERROR",
      message: "Unable to reach the service. Check your connection and try again.",
      status: 0,
    });
    this.name = "NetworkError";
  }
}

export class TimeoutError extends APIError {
  constructor(timeoutMs: number, cause?: unknown) {
    super({
      cause,
      code: "REQUEST_TIMEOUT",
      details: { timeoutMs },
      message: "The request took too long. Please try again.",
      status: 408,
    });
    this.name = "TimeoutError";
  }
}

export class AuthenticationError extends APIError {
  constructor(options: Omit<ApiErrorOptions, "status">) {
    super({ ...options, status: 401 });
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends APIError {
  constructor(options: Omit<ApiErrorOptions, "status">) {
    super({ ...options, status: 403 });
    this.name = "AuthorizationError";
  }
}

export class ValidationError extends APIError {
  constructor(options: Omit<ApiErrorOptions, "status">) {
    super({ ...options, status: 422 });
    this.name = "ValidationError";
  }
}

export class NotFoundError extends APIError {
  constructor(options: Omit<ApiErrorOptions, "status">) {
    super({ ...options, status: 404 });
    this.name = "NotFoundError";
  }
}

export class ConflictError extends APIError {
  constructor(options: Omit<ApiErrorOptions, "status">) {
    super({ ...options, status: 409 });
    this.name = "ConflictError";
  }
}

export class RateLimitError extends APIError {
  constructor(options: Omit<ApiErrorOptions, "status">) {
    super({ ...options, status: 429 });
    this.name = "RateLimitError";
  }
}

export class ServerError extends APIError {
  constructor(options: ApiErrorOptions) {
    super(options);
    this.name = "ServerError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readErrorCode(payload: unknown, status: number): string {
  if (isRecord(payload) && typeof payload.code === "string") {
    return payload.code;
  }

  return `HTTP_${status}`;
}

function readErrorMessage(payload: unknown, status: number): string {
  if (isRecord(payload)) {
    if (typeof payload.message === "string") {
      return payload.message;
    }

    if (typeof payload.detail === "string") {
      if (status >= 500 && typeof payload.request_id === "string") {
        return `${payload.detail} (reference: ${payload.request_id})`;
      }
      return payload.detail;
    }
  }

  return `The request could not be completed (HTTP ${status}).`;
}

export function createHttpError(status: number, payload: unknown): APIError {
  const options: ApiErrorOptions = {
    code: readErrorCode(payload, status),
    details: payload,
    message: readErrorMessage(payload, status),
    status,
  };

  switch (status) {
    case 400:
      return new APIError(options);
    case 401:
      return new AuthenticationError(options);
    case 403:
      return new AuthorizationError(options);
    case 404:
      return new NotFoundError(options);
    case 409:
      return new ConflictError(options);
    case 422:
      return new ValidationError(options);
    case 429:
      return new RateLimitError(options);
    case 500:
    case 502:
    case 503:
    case 504:
      return new ServerError(options);
    default:
      return new APIError(options);
  }
}
