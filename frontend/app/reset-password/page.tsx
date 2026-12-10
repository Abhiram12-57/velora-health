"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, HeartPulse, KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitResetPassword } from "@/lib/auth/client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const effectiveToken = token.trim();
    if (!effectiveToken) {
      setError("Password reset token is required. Open the secure link from your reset email.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please verify both fields.");
      return;
    }

    setSubmitting(true);

    try {
      await submitResetPassword(effectiveToken, newPassword);
      setSuccess(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to reset password. Token may be invalid or expired.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-xl rounded-2xl">
      <CardHeader className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
            <HeartPulse className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-slate-900 dark:text-white">Velora Health</span>
        </div>
        <div>
          <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">Reset your password</CardTitle>
          <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Choose a strong new password for your account.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {success ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200 text-sm">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Password Reset Successful</span>
              </div>
              <p className="leading-relaxed">Password reset successfully. You can now log in with your new credentials.</p>
            </div>
            <Link href="/login" className="block">
              <Button className="w-full bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs h-10 shadow-md">
                Back to Login
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!initialToken && (
              <div className="space-y-1.5">
                <Label htmlFor="token" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Token from reset email
                </Label>
                <Input
                  id="token"
                  type="text"
                  placeholder="Paste the token from your reset email"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                  className="h-10 text-xs font-mono"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Open the secure link in your password reset email. If you do not have an email, request a new link after email delivery is set up.
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                New Password
              </Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                  className="pl-9 h-10 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Confirm New Password
              </Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                  className="pl-9 h-10 text-xs"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting || !token}
              className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs h-10 shadow-md"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Resetting password...
                </>
              ) : (
                "Reset password"
              )}
            </Button>
          </form>
        )}

        <div className="pt-2 text-center">
          <Link href="/login" className="inline-flex items-center text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
            Back to Login
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12">
      <Suspense fallback={<div className="text-xs text-slate-500">Loading reset form...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}

