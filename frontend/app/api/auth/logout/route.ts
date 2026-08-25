import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/auth/bff";
import { clearAuthCookies, getRefreshToken } from "@/lib/auth/cookies";

export async function POST() {
  const refreshToken = await getRefreshToken();
  if (refreshToken) await fetch(`${getBackendApiUrl()}/auth/logout`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ refresh_token: refreshToken }), cache: "no-store" });
  await clearAuthCookies();
  return new NextResponse(null, { status: 204 });
}
