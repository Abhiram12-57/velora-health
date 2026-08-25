"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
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
  return error instanceof Error ? error.message : "We could not complete your request. Please try again.";
}

export function AuthForm({ mode }: Readonly<{ mode: AuthMode }>) {
  const { authenticated, loading, login, register } = useAuth();
  const router = useRouter();
  const [loginCredentials, setLoginCredentials] = useState<LoginCredentials>(initialLoginCredentials);
  const [registerCredentials, setRegisterCredentials] = useState<RegisterCredentials>(initialRegisterCredentials);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isRegistration = mode === "register";

  useEffect(() => {
    if (!loading && authenticated) router.replace("/dashboard");
  }, [authenticated, loading, router]);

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
      if (isRegistration) {
        await register(registerCredentials);
      } else {
        await login(loginCredentials);
      }
      router.replace("/dashboard");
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
      <Card className="w-full max-w-md border-border/70 shadow-lg">
        <CardHeader>
          <Link href="/" className="mb-3 text-lg font-bold text-primary">Velora Health</Link>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} aria-busy={submitting}>
            {isRegistration ? <div className="space-y-2"><Label htmlFor="full_name">Full name</Label><Input id="full_name" name="full_name" autoComplete="name" value={registerCredentials.full_name} onChange={(event) => updateRegisterField("full_name", event.target.value)} minLength={2} maxLength={100} required /></div> : null}
            <div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" name="email" type="email" autoComplete="email" value={isRegistration ? registerCredentials.email : loginCredentials.email} onChange={(event) => isRegistration ? updateRegisterField("email", event.target.value) : updateLoginField("email", event.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" autoComplete={isRegistration ? "new-password" : "current-password"} value={isRegistration ? registerCredentials.password : loginCredentials.password} onChange={(event) => isRegistration ? updateRegisterField("password", event.target.value) : updateLoginField("password", event.target.value)} minLength={isRegistration ? 8 : 1} maxLength={72} required /></div>
            {error ? <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{error}</p> : null}
            <Button type="submit" className="w-full">{submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> {isRegistration ? "Creating account…" : "Signing in…"}</> : isRegistration ? "Create account" : "Sign in"}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">{isRegistration ? "Already have an account?" : "New to Velora Health?"} <Link className="font-medium text-primary hover:underline" href={isRegistration ? "/login" : "/register"}>{isRegistration ? "Sign in" : "Create an account"}</Link></p>
        </CardContent>
      </Card>
    </main>
  );
}
