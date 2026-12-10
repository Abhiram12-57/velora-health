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

export async function proxyBackendRequest(
  request: Request,
  targetPath: string,
  options?: { allowAnonymous?: boolean }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const authHeader = request.headers.get("authorization");
  const cookieToken = cookieStore.get("velora_access_token")?.value;
  const token = cookieToken || (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined);

  if (!token && !options?.allowAnonymous) {
    console.warn(`[BFF Proxy] 401 Unauthorized - No active session for ${request.method} ${new URL(request.url).pathname}`);
    return NextResponse.json({ code: "AUTHENTICATION_REQUIRED", message: "No active session." }, { status: 401 });
  }

  const backendUrl = new URL(`${getBackendApiUrl()}${targetPath}${new URL(request.url).search}`);
  const headers = new Headers(request.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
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

  try {
    const response = await fetch(backendUrl, {
      body: body instanceof FormData ? body : typeof body === "string" ? body : undefined,
      cache: "no-store",
      headers,
      method: request.method,
    });

    console.log(`[BFF Proxy] ${request.method} ${new URL(request.url).pathname} -> ${backendUrl.toString()} (${response.status})`);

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
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Backend connection error";
    console.error(`[BFF Proxy Error] ${request.method} ${new URL(request.url).pathname} -> ${backendUrl.toString()} failed: ${errorMsg}`);
    return NextResponse.json({ code: "BACKEND_UNAVAILABLE", message: `Failed to connect to backend: ${errorMsg}` }, { status: 502 });
  }
}
