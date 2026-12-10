"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, HeartPulse, Loader2, Mail, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestForgotPassword } from "@/lib/auth/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const res = await requestForgotPassword(email.trim());
      setSuccessMessage(res.message || "If an account exists for this email, a password reset link has been sent.");
    } catch {
      setErrorMessage("We couldn’t process the request right now. Please try again shortly.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12">
      <Card className="w-full max-w-md border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-xl rounded-2xl">
        <CardHeader className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
              <HeartPulse className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">Velora Health</span>
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">Recover your account</CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter your registered email address to receive a secure password reset link.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {successMessage ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Reset Link Request Submitted</span>
              </div>
              <p className="leading-relaxed">{successMessage}</p>
              <p className="text-[11px] leading-relaxed text-emerald-900/75 dark:text-emerald-200/75">
                If an account exists and email delivery is available, a secure link will arrive shortly. Check your spam folder too. If no email arrives, the service may need its SMTP settings configured; request a new link after that is fixed.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="e.g. user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="pl-9 h-10 text-xs"
                  />
                </div>
              </div>
              <Button type="submit" disabled={submitting} className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs h-10 shadow-md">
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending link...
                  </>
                ) : (
                  "Send reset link"
                )}
              </Button>
            </form>
          )}

          {errorMessage && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-300">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="pt-2 text-center">
            <Link href="/login" className="inline-flex items-center text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back to Login
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

