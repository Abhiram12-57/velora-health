import type { RetryOptions } from "./types";

const REQUIRED_ENVIRONMENT_VARIABLES = {
  apiBaseUrl: "NEXT_PUBLIC_API_URL",
} as const;

const DEFAULT_TIMEOUT_MS = 30_000;

const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  initialDelayMs: 250,
  jitterRatio: 0.2,
  maxDelayMs: 2_000,
  maxRetries: 2,
};

const DEFAULT_HEADERS = {
  Accept: "application/json",
} as const;

const JSON_CONTENT_TYPE = "application/json";
const SERVER_USER_AGENT = "VeloraHealth-Web-BFF/1.0";

function readRequiredEnvironmentVariable(name: string, value: string | undefined): string {

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, "");
}

export const API_CONFIG = Object.freeze({
  apiVersion: "v1",
  get baseUrl(): string {
    if (typeof window !== "undefined" && window.location?.origin) {
      return `${window.location.origin}/api`;
    }
    return normalizeBaseUrl(
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api",
    );
  },
  defaultHeaders: DEFAULT_HEADERS,
  jsonContentType: JSON_CONTENT_TYPE,
  retry: DEFAULT_RETRY_OPTIONS,
  serverUserAgent: SERVER_USER_AGENT,
  timeoutMs: DEFAULT_TIMEOUT_MS,
});
