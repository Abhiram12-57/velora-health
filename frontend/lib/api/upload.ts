import { request } from "./request";
import type { UploadOptions } from "./types";

export function upload<TResponse>(
  path: string,
  formData: FormData,
  options?: UploadOptions,
): Promise<TResponse> {
  return request<TResponse, FormData>(path, {
    ...options,
    body: formData,
    method: options?.method ?? "POST",
  });
}
