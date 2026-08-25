"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { DashboardBreadcrumbs } from "@/components/dashboard/dashboard-breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { hasRole } from "@/lib/auth/guards";

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Welcome back",
    subtitle: "Your care workspace is ready for appointments, records, and coordinated follow-up.",
  },
  "/dashboard/profile": {
    title: "Profile",
    subtitle: "Your profile details and account information will appear here.",
  },
  "/dashboard/settings": {
    title: "Settings",
    subtitle: "Workspace settings and preferences will appear here.",
  },
};

export function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { authenticated, loading, user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const meta = useMemo(() => pageMeta[pathname] ?? pageMeta["/dashboard"], [pathname]);

  useEffect(() => {
    if (!loading && !authenticated) {
      router.replace("/login");
    }
  }, [authenticated, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-6 text-sm text-muted-foreground shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          Preparing your dashboard…
        </div>
      </div>
    );
  }

  if (!authenticated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <Card className="w-full max-w-md border-destructive/30 bg-card/80">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <CardTitle>Access required</CardTitle>
            </div>
            <CardDescription>Please sign in to continue.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/login")} className="w-full">
              Sign in
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const canAccess = hasRole(user, ["ADMIN", "DOCTOR", "PATIENT"]);
  if (!canAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <Card className="w-full max-w-md border-destructive/30 bg-card/80">
          <CardHeader>
            <CardTitle>Permission required</CardTitle>
            <CardDescription>Your account does not have access to the dashboard.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader title={meta.title} />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="hidden w-72 shrink-0 rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm lg:block">
          <div className="mb-4">
            <p className="text-sm font-semibold text-foreground">Velora Health</p>
            <p className="text-sm text-muted-foreground">Authenticated workspace</p>
          </div>
          <DashboardNav />
        </aside>
        <main className="flex-1">
          <div className="mb-4">
            <DashboardBreadcrumbs />
          </div>
          <div className="rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm sm:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
