"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { VeloraLogo } from "@/components/brand/VeloraLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import type { LoginCredentials, RegisterCredentials } from "@/lib/auth/types";

type AuthMode = "login" | "register";

const initialLoginCredentials: LoginCredentials = { email: "", password: "" };
const initialRegisterCredentials: RegisterCredentials = { full_name: "", ...initialLoginCredentials };

function readErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message;
    if (msg.includes("already registered") || msg.includes("already exists")) {
      return "An account with this email already exists.";
    }
    if (msg.includes("Invalid credentials") || msg.includes("Incorrect email or password")) {
      return "Invalid email or password. Please try again.";
    }
    return msg;
  }
  return "We could not complete your request. Please try again.";
}

export function AuthForm({ mode }: Readonly<{ mode: AuthMode }>) {
  const { authenticated, loading, login, register, user } = useAuth();
  const router = useRouter();
  const [loginCredentials, setLoginCredentials] = useState<LoginCredentials>(initialLoginCredentials);
  const [registerCredentials, setRegisterCredentials] = useState<RegisterCredentials>(initialRegisterCredentials);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isRegistration = mode === "register";

  useEffect(() => {
    if (!loading && authenticated) {
      const adminReturn = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("next") === "/admin";
      router.replace(user?.role === "ADMIN" ? (adminReturn ? "/admin" : "/dashboard/admin") : "/dashboard");
    }
  }, [authenticated, loading, router, user]);

  function updateLoginField(field: keyof LoginCredentials, value: string): void {
    setLoginCredentials((current) => ({ ...current, [field]: value }));
  }

  function updateRegisterField(field: keyof RegisterCredentials, value: string): void {
    setRegisterCredentials((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const authenticatedUser = isRegistration
        ? await register({
          ...registerCredentials,
          email: registerCredentials.email.trim().toLowerCase(),
          full_name: registerCredentials.full_name.trim(),
        })
        : await login({
          ...loginCredentials,
          email: loginCredentials.email.trim().toLowerCase(),
        });
      if (!authenticatedUser) throw new Error("We could not load your account. Please sign in again.");
      const adminReturn = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("next") === "/admin";
      router.replace(authenticatedUser.role === "ADMIN" ? (adminReturn ? "/admin" : "/dashboard/admin") : "/dashboard");
    } catch (submissionError) {
      setError(readErrorMessage(submissionError));
    } finally {
      setSubmitting(false);
    }
  }

  const title = isRegistration ? "Create your account" : "Welcome back";
  const description = isRegistration ? "Create a secure patient account to manage your care." : "Sign in to access your healthcare workspace.";

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
      <Card className="w-full max-w-md border-border bg-card/90 backdrop-blur-sm shadow-xl rounded-3xl">
        <CardHeader className="space-y-2 pb-6">
          <VeloraLogo linked />
          <CardTitle className="text-xl font-bold text-foreground">{title}</CardTitle>
          <CardDescription className="text-xs text-muted-foreground">{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} aria-busy={submitting}>
            {isRegistration ? (
              <div className="space-y-1.5">
                <Label htmlFor="full_name" className="text-xs font-semibold text-foreground">
                  Full name
                </Label>
                <Input
                  id="full_name"
                  name="full_name"
                  autoComplete="name"
                  value={registerCredentials.full_name}
                  onChange={(event) => updateRegisterField("full_name", event.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                  className="h-10 text-xs"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-foreground">
                Email address
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={isRegistration ? registerCredentials.email : loginCredentials.email}
                onChange={(event) =>
                  isRegistration ? updateRegisterField("email", event.target.value) : updateLoginField("email", event.target.value)
                }
                required
                className="h-10 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold text-foreground">
                  Password
                </Label>
                {!isRegistration && (
                  <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isRegistration ? "new-password" : "current-password"}
                value={isRegistration ? registerCredentials.password : loginCredentials.password}
                onChange={(event) =>
                  isRegistration ? updateRegisterField("password", event.target.value) : updateLoginField("password", event.target.value)
                }
                minLength={isRegistration ? 8 : 1}
                maxLength={72}
                required
                className="h-10 text-xs"
              />
            </div>

            {error ? (
              <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive" role="alert">
                {error}
              </p>
            ) : null}

            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs h-10 shadow-md">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  {isRegistration ? "Creating account…" : "Signing in…"}
                </>
              ) : isRegistration ? (
                "Create account"
              ) : (
                "Sign in"
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {isRegistration ? "Already have an account?" : "New to Velora Health?"}{" "}
            <Link className="font-semibold text-primary hover:underline" href={isRegistration ? "/login" : "/register"}>
              {isRegistration ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
