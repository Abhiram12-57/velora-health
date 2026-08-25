import { proxyBackendRequest } from "@/lib/api/backend-proxy";

const targetPath = (request: Request) =>
  "/notifications" + new URL(request.url).pathname.replace(/^\/api\/notifications/, "");

export async function GET(request: Request) {
  return proxyBackendRequest(request, targetPath(request));
}

export async function PATCH(request: Request) {
  return proxyBackendRequest(request, targetPath(request));
}
