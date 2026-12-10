import { proxyBackendRequest } from "@/lib/api/backend-proxy";

function targetPath(request: Request) {
  return "/assessments" + new URL(request.url).pathname.replace(/^\/api\/assessments/, "");
}

export async function GET(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function POST(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
