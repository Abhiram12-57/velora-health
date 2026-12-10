import { proxyBackendRequest } from "@/lib/api/backend-proxy";

function targetPath(request: Request) {
  return "/notifications" + new URL(request.url).pathname.replace(/^\/api\/notifications/, "");
}

export async function GET(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function POST(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function PUT(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function PATCH(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function DELETE(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
