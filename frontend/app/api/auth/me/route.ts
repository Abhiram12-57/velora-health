import { NextResponse } from "next/server";
import { fetchAuthenticatedUser } from "@/lib/auth/bff";
import { getAccessToken, getRefreshToken } from "@/lib/auth/cookies";

export async function GET() {
  const token = await getAccessToken();
  if (!token) {
    const refreshToken = await getRefreshToken();
    return NextResponse.json(
      { user: null, code: refreshToken ? "ACCESS_TOKEN_MISSING" : "NO_ACTIVE_SESSION" },
      { status: 401 },
    );
  }
  const user = await fetchAuthenticatedUser(token);
  if (!user) return NextResponse.json({ user: null, code: "SESSION_EXPIRED" }, { status: 401 });
  return NextResponse.json({ user });
}
