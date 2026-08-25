import { NextResponse } from "next/server";
import { fetchAuthenticatedUser, getBackendApiUrl, isBackendTokenPair } from "@/lib/auth/bff";
import { clearAuthCookies, getRefreshToken, setAuthCookies } from "@/lib/auth/cookies";

export async function POST() {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return NextResponse.json({ code: "AUTHENTICATION_REQUIRED", message: "No active session." }, { status: 401 });
  const response = await fetch(`${getBackendApiUrl()}/auth/refresh`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "VeloraHealth-Web-BFF/1.0" }, body: JSON.stringify({ refresh_token: refreshToken }), cache: "no-store" });
  if (!response.ok) { await clearAuthCookies(); return NextResponse.json({ code: "SESSION_EXPIRED", message: "Your session has expired." }, { status: 401 }); }
  const payload: unknown = await response.json();
  if (!isBackendTokenPair(payload)) return NextResponse.json({ code: "INVALID_AUTH_RESPONSE", message: "The authentication service returned an invalid response." }, { status: 502 });
  const user = await fetchAuthenticatedUser(payload.access_token);
  if (!user) { await clearAuthCookies(); return NextResponse.json({ code: "INVALID_AUTH_RESPONSE", message: "The authentication service did not return a valid user session." }, { status: 502 }); }
  await setAuthCookies(payload.access_token, payload.refresh_token);
  return NextResponse.json({ user });
}
