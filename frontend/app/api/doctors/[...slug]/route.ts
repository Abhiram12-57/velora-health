import { proxyBackendRequest } from "@/lib/api/backend-proxy";
const targetPath = (request: Request) => "/doctors" + new URL(request.url).pathname.replace(/^\/api\/doctors/, "");
export async function GET(request: Request) { return proxyBackendRequest(request, targetPath(request)); }
