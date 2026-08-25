import { proxyBackendRequest } from "@/lib/api/backend-proxy";
export async function GET(request: Request) { return proxyBackendRequest(request, "/doctor/available-slots"); }
