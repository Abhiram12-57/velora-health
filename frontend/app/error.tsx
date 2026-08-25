"use client";

import { useEffect } from "react";

interface ErrorPageProps { error: Error & { digest?: string }; reset: () => void; }

export default function ErrorPage({ error, reset }: Readonly<ErrorPageProps>) {
  useEffect(() => { console.error("Unhandled application error", { digest: error.digest }); }, [error]);
  return <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6"><section className="w-full rounded-xl border border-border/70 bg-card p-6"><h1 className="text-2xl font-semibold">Something went wrong</h1><p className="mt-2 text-muted-foreground">Please try again. If the problem continues, contact support.</p><button type="button" className="mt-4 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground" onClick={reset}>Try again</button></section></main>;
}
