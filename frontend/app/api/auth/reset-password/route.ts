import { NextResponse } from "next/server";
import { z } from "zod";
import { getBackendApiUrl } from "@/lib/auth/bff";

const schema = z.object({
  token: z.string().min(1),
  new_password: z.string().min(8, "Password must be at least 8 characters long").max(72),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: "Invalid token or password requirements." },
        { status: 422 }
      );
    }

    const response = await fetch(`${getBackendApiUrl()}/auth/reset-password`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "VeloraHealth-Web-BFF/1.0",
      },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });

    const payload = await response.json();
    return NextResponse.json(payload, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Unable to complete password reset. Please try again." },
      { status: 500 }
    );
  }
}

