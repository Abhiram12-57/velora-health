import { proxyBackendRequest } from "@/lib/api/backend-proxy";

export async function GET(request: Request) {
  return proxyBackendRequest(request, "/documents" + new URL(request.url).pathname.replace(/^\/api\/documents/, ""));
}

export async function POST(request: Request) {
  return proxyBackendRequest(request, "/documents" + new URL(request.url).pathname.replace(/^\/api\/documents/, ""));
}

export async function PUT(request: Request) {
  return proxyBackendRequest(request, "/documents" + new URL(request.url).pathname.replace(/^\/api\/documents/, ""));
}

export async function PATCH(request: Request) {
  return proxyBackendRequest(request, "/documents" + new URL(request.url).pathname.replace(/^\/api\/documents/, ""));
}

export async function DELETE(request: Request) {
  return proxyBackendRequest(request, "/documents" + new URL(request.url).pathname.replace(/^\/api\/documents/, ""));
}
