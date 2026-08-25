import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/auth/bff";

function isBinaryResponse(contentType: string | null): boolean {
  if (!contentType) return false;

  return (
    contentType.includes("application/pdf") ||
    contentType.includes("image/") ||
    contentType.includes("application/octet-stream") ||
    contentType.includes("application/vnd") ||
    contentType.includes("application/zip")
  );
}

export async function proxyBackendRequest(request: Request, targetPath: string): Promise<NextResponse> {
  const token = (await cookies()).get("velora_access_token")?.value;
  if (!token) {
    return NextResponse.json({ code: "AUTHENTICATION_REQUIRED", message: "No active session." }, { status: 401 });
  }

  const backendUrl = new URL(`${getBackendApiUrl()}${targetPath}${new URL(request.url).search}`);
  const headers = new Headers(request.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.delete("host");
  headers.delete("content-length");

  const contentType = request.headers.get("content-type") ?? "";
  const isFormData = contentType.includes("multipart/form-data");

  const body = request.method === "GET" || request.method === "HEAD"
    ? undefined
    : isFormData
      ? await request.formData()
      : await request.text();

  if (body instanceof FormData) {
    headers.delete("content-type");
  } else if (typeof body === "string" && body.length > 0 && !contentType.includes("application/json")) {
    headers.set("content-type", contentType || "application/json");
  }

  const response = await fetch(backendUrl, {
    body: body instanceof FormData ? body : typeof body === "string" ? body : undefined,
    cache: "no-store",
    headers,
    method: request.method,
  });

  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete("content-length");

  if (response.status === 204 || response.status === 205) {
    return new NextResponse(null, { status: response.status, headers: responseHeaders });
  }

  const contentTypeHeader = responseHeaders.get("content-type");
  if (isBinaryResponse(contentTypeHeader)) {
    const arrayBuffer = await response.arrayBuffer();
    return new NextResponse(Buffer.from(arrayBuffer), { status: response.status, headers: responseHeaders });
  }

  const text = await response.text();
  if (!text) {
    return new NextResponse(null, { status: response.status, headers: responseHeaders });
  }

  if (contentTypeHeader?.includes("application/json")) {
    try {
      return NextResponse.json(JSON.parse(text), { status: response.status, headers: responseHeaders });
    } catch {
      return new NextResponse(text, { status: response.status, headers: responseHeaders });
    }
  }

  return new NextResponse(text, { status: response.status, headers: responseHeaders });
}
