import { NextResponse } from "next/server";
import { z } from "zod";
import { getBackendApiUrl } from "@/lib/auth/bff";

const schema = z.object({ email: z.string().email() });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", message: "Invalid email address format." },
        { status: 422 }
      );
    }

    const response = await fetch(`${getBackendApiUrl()}/auth/forgot-password`, {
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
      { message: "Unable to process password reset request. Please try again." },
      { status: 500 }
    );
  }
}

