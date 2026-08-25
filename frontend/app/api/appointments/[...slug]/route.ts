import { proxyBackendRequest } from "@/lib/api/backend-proxy";
const targetPath = (request: Request) => "/appointments" + new URL(request.url).pathname.replace(/^\/api\/appointments/, "");
export async function GET(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function POST(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function PATCH(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
export async function DELETE(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
