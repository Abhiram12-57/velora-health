import { proxyBackendRequest } from "@/lib/api/backend-proxy";

export async function GET(request: Request) {
  return proxyBackendRequest(request, "/medical-records" + new URL(request.url).pathname.replace(/^\/api\/medical-records/, ""));
}

export async function POST(request: Request) {
  return proxyBackendRequest(request, "/medical-records" + new URL(request.url).pathname.replace(/^\/api\/medical-records/, ""));
}

export async function PUT(request: Request) {
  return proxyBackendRequest(request, "/medical-records" + new URL(request.url).pathname.replace(/^\/api\/medical-records/, ""));
}

export async function PATCH(request: Request) {
  return proxyBackendRequest(request, "/medical-records" + new URL(request.url).pathname.replace(/^\/api\/medical-records/, ""));
}

export async function DELETE(request: Request) {
  return proxyBackendRequest(request, "/medical-records" + new URL(request.url).pathname.replace(/^\/api\/medical-records/, ""));
}
