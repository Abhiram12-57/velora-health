import { proxyBackendRequest } from "@/lib/api/backend-proxy";

function targetPath(request: Request): string {
  const url = new URL(request.url);
  const subpath = url.pathname.replace(/^\/api\/abdm\/?/, "");
  if (!subpath) {
    return "/abdm/status";
  }
  return `/abdm/${subpath}`;
}

function isAnonymousAllowed(request: Request): boolean {
  const path = targetPath(request);
  return path === "/abdm/status";
}

export async function GET(request: Request) {
  const path = targetPath(request);
  return proxyBackendRequest(request, path, { allowAnonymous: isAnonymousAllowed(request) });
}

export async function POST(request: Request) {
  const path = targetPath(request);
  return proxyBackendRequest(request, path, { allowAnonymous: false });
}

export async function PUT(request: Request) {
  const path = targetPath(request);
  return proxyBackendRequest(request, path, { allowAnonymous: false });
}

export async function PATCH(request: Request) {
  const path = targetPath(request);
  return proxyBackendRequest(request, path, { allowAnonymous: false });
}

export async function DELETE(request: Request) {
  const path = targetPath(request);
  return proxyBackendRequest(request, path, { allowAnonymous: false });
}
