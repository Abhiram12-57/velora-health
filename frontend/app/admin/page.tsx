"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { VeloraLogo } from "@/components/brand/VeloraLogo";

export default function AdminEntryPage() {
  const { loading, user } = useAuth(); const router = useRouter();
  useEffect(() => { if (!loading && user?.role === "ADMIN") router.replace("/dashboard/admin"); }, [loading, user, router]);
  if (loading || user?.role === "ADMIN") return <main className="grid min-h-screen place-items-center text-muted-foreground">Checking administrator access…</main>;
  return <main className="grid min-h-screen place-items-center bg-muted/30 px-4"><section className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-xl"><div className="mb-6 flex justify-center"><VeloraLogo linked/></div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck/></span><h1 className="mt-5 text-2xl font-bold">Administrator portal</h1><p className="mt-2 text-sm text-muted-foreground">Sign in with an administrator account to manage Velora.</p><Button asChild className="mt-6 w-full"><Link href="/login?next=%2Fadmin">Administrator sign in</Link></Button><p className="mt-5 text-xs text-muted-foreground"><Link href="/" className="hover:text-primary">Back to Velora Health</Link></p></section></main>;
}
