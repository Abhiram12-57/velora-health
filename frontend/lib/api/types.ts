export type HttpMethod = "DELETE" | "GET" | "HEAD" | "PATCH" | "POST" | "PUT";

export type JsonPrimitive = boolean | null | number | string;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

export interface JsonObject {
  readonly [key: string]: JsonValue;
}

export type QueryParameterValue = boolean | Date | number | string;
export type QueryParameters = Record<
  string,
  QueryParameterValue | readonly QueryParameterValue[] | null | undefined
>;

export interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiErrorResponse {
  code: string;
  details?: unknown;
  message: string;
  status: number;
}

/** A structured validation issue returned by FastAPI/Pydantic. */
export interface FastApiValidationIssue {
  loc: readonly (number | string)[];
  msg: string;
  type: string;
}

/** Extension points for a future BFF-managed session recovery flow. */
export interface AuthenticationCallbacks {
  onAuthenticationRequired?: (error: ApiErrorResponse) => void | Promise<void>;
  refreshSession?: () => Promise<boolean>;
}

export interface SortOptions {
  direction: "asc" | "desc";
  field: string;
}

export interface FilterOptions {
  [key: string]: QueryParameterValue | readonly QueryParameterValue[] | null | undefined;
}

export interface RetryOptions {
  initialDelayMs?: number;
  jitterRatio?: number;
  maxDelayMs?: number;
  maxRetries?: number;
}

export type RequestBody = BodyInit | JsonObject | JsonValue[];

export interface RequestOptions<TBody = never> {
  body?: TBody;
  cache?: RequestCache;
  credentials?: RequestCredentials;
  headers?: HeadersInit;
  method?: HttpMethod;
  query?: QueryParameters;
  retry?: RetryOptions | false;
  signal?: AbortSignal;
  skipAuthRecovery?: boolean;
  timeoutMs?: number;
}

export type RequestMethodOptions = Omit<RequestOptions<never>, "body" | "method">;

export interface UploadOptions extends RequestMethodOptions {
  method?: "PATCH" | "POST" | "PUT";
}
