import { cookies } from "next/headers";

export const ACCESS_TOKEN_COOKIE = "velora_access_token";
export const REFRESH_TOKEN_COOKIE = "velora_refresh_token";

const cookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export async function getAccessToken(): Promise<string | undefined> { return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value; }
export async function getRefreshToken(): Promise<string | undefined> { return (await cookies()).get(REFRESH_TOKEN_COOKIE)?.value; }
export async function setAuthCookies(accessToken: string, refreshToken: string): Promise<void> { const store = await cookies(); store.set(ACCESS_TOKEN_COOKIE, accessToken, cookieOptions); store.set(REFRESH_TOKEN_COOKIE, refreshToken, cookieOptions); }
export async function clearAuthCookies(): Promise<void> { const store = await cookies(); store.set(ACCESS_TOKEN_COOKIE, "", { ...cookieOptions, maxAge: 0 }); store.set(REFRESH_TOKEN_COOKIE, "", { ...cookieOptions, maxAge: 0 }); }
