export type ApiLogLevel = "debug" | "error" | "warn";

export interface ApiLogger {
  log(level: ApiLogLevel, message: string, context?: Readonly<Record<string, unknown>>): void;
}

/** Creates an opt-in diagnostic logger; production logging is disabled by default. */
export function createApiLogger(enabled = process.env.NODE_ENV !== "production"): ApiLogger {
  return {
    log(level, message, context) {
      if (!enabled) return;
      console[level](`[api] ${message}`, context);
    },
  };
}

export const apiLogger = createApiLogger(false);
