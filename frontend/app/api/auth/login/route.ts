import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchAuthenticatedUser, getBackendApiUrl, isBackendTokenPair } from "@/lib/auth/bff";
import { setAuthCookies } from "@/lib/auth/cookies";

const schema = z.object({ email: z.email(), password: z.string().min(1) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ code: "VALIDATION_ERROR", message: "Invalid login request.", details: parsed.error.flatten() }, { status: 422 });
  const response = await fetch(`${getBackendApiUrl()}/auth/login`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "VeloraHealth-Web-BFF/1.0" }, body: JSON.stringify(parsed.data), cache: "no-store" });
  const payload: unknown = await response.json();
  if (!response.ok) return NextResponse.json(payload, { status: response.status });
  if (!isBackendTokenPair(payload)) return NextResponse.json({ code: "INVALID_AUTH_RESPONSE", message: "The authentication service returned an invalid response." }, { status: 502 });
  const user = await fetchAuthenticatedUser(payload.access_token);
  if (!user) return NextResponse.json({ code: "INVALID_AUTH_RESPONSE", message: "The authentication service did not return a valid user session." }, { status: 502 });
  await setAuthCookies(payload.access_token, payload.refresh_token);
  return NextResponse.json({ user });
}
