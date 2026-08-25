import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchAuthenticatedUser, getBackendApiUrl, isBackendTokenPair } from "@/lib/auth/bff";
import { setAuthCookies } from "@/lib/auth/cookies";

const schema = z.object({ full_name: z.string().trim().min(2).max(100), email: z.email(), password: z.string().min(8).max(72) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ code: "VALIDATION_ERROR", message: "Enter a valid name, email address, and password of at least 8 characters.", details: parsed.error.flatten() }, { status: 422 });
  const registration = await fetch(`${getBackendApiUrl()}/auth/register`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "VeloraHealth-Web-BFF/1.0" }, body: JSON.stringify(parsed.data), cache: "no-store" });
  const registrationPayload: unknown = await registration.json();
  if (!registration.ok) return NextResponse.json(registrationPayload, { status: registration.status });
  const login = await fetch(`${getBackendApiUrl()}/auth/login`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "VeloraHealth-Web-BFF/1.0" }, body: JSON.stringify({ email: parsed.data.email, password: parsed.data.password }), cache: "no-store" });
  const loginPayload: unknown = await login.json();
  if (!login.ok || !isBackendTokenPair(loginPayload)) return NextResponse.json({ code: "SESSION_CREATION_FAILED", message: "Your account was created, but a session could not be started. Please sign in." }, { status: 502 });
  const user = await fetchAuthenticatedUser(loginPayload.access_token);
  if (!user) return NextResponse.json({ code: "INVALID_AUTH_RESPONSE", message: "The authentication service did not return a valid user session." }, { status: 502 });
  await setAuthCookies(loginPayload.access_token, loginPayload.refresh_token);
  return NextResponse.json({ user }, { status: 201 });
}
