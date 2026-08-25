import { proxyBackendRequest } from "@/lib/api/backend-proxy";

const targetPath = (request: Request) =>
  "/admin" + new URL(request.url).pathname.replace(/^\/api\/admin/, "");

export async function GET(request: Request) {
  return proxyBackendRequest(request, targetPath(request));
}

export async function PATCH(request: Request) {
  return proxyBackendRequest(request, targetPath(request));
}
