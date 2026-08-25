import { NextResponse } from "next/server";
import { fetchAuthenticatedUser } from "@/lib/auth/bff";
import { getAccessToken } from "@/lib/auth/cookies";

export async function GET() {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ user: null }, { status: 401 });
  const user = await fetchAuthenticatedUser(token);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}
