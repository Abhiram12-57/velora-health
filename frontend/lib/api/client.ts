import { request } from "./request";
import type { RequestMethodOptions, RequestOptions } from "./types";

export function get<TResponse>(path: string, options?: RequestMethodOptions): Promise<TResponse> {
  return request<TResponse>(path, { ...options, method: "GET" });
}

export function head<TResponse>(path: string, options?: RequestMethodOptions): Promise<TResponse> {
  return request<TResponse>(path, { ...options, method: "HEAD" });
}

export function post<TResponse, TBody>(
  path: string,
  body: TBody,
  options?: Omit<RequestOptions<TBody>, "body" | "method">,
): Promise<TResponse> {
  return request<TResponse, TBody>(path, { ...options, body, method: "POST" });
}

export function put<TResponse, TBody>(
  path: string,
  body: TBody,
  options?: Omit<RequestOptions<TBody>, "body" | "method">,
): Promise<TResponse> {
  return request<TResponse, TBody>(path, { ...options, body, method: "PUT" });
}

export function patch<TResponse, TBody>(
  path: string,
  body: TBody,
  options?: Omit<RequestOptions<TBody>, "body" | "method">,
): Promise<TResponse> {
  return request<TResponse, TBody>(path, { ...options, body, method: "PATCH" });
}

export function deleteRequest<TResponse>(
  path: string,
  options?: RequestMethodOptions,
): Promise<TResponse> {
  return request<TResponse>(path, { ...options, method: "DELETE" });
}

export const apiClient = {
  delete: deleteRequest,
  get,
  head,
  patch,
  post,
  put,
} as const;
