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
  baseUrl: normalizeBaseUrl(
    readRequiredEnvironmentVariable(
      REQUIRED_ENVIRONMENT_VARIABLES.apiBaseUrl,
      process.env.NEXT_PUBLIC_API_URL,
    ),
  ),
  defaultHeaders: DEFAULT_HEADERS,
  jsonContentType: JSON_CONTENT_TYPE,
  retry: DEFAULT_RETRY_OPTIONS,
  serverUserAgent: SERVER_USER_AGENT,
  timeoutMs: DEFAULT_TIMEOUT_MS,
});
