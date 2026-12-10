"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, ChevronLeft, ChevronRight, HeartPulse, Loader2, LogOut } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { DashboardBreadcrumbs } from "@/components/dashboard/dashboard-breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { hasRole } from "@/lib/auth/guards";

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Health Operations Hub",
    subtitle: "Real-time health monitoring, clinical records, and AI assistance.",
  },
  "/dashboard/profile": {
    title: "Profile & Account Settings",
    subtitle: "Manage your medical clinical profile and account credentials.",
  },
  "/dashboard/patient": {
    title: "Patient Dashboard",
    subtitle: "Overview of your active medical status, records, and appointments.",
  },
  "/dashboard/appointments": {
    title: "Appointments & Consultations",
    subtitle: "Schedule consultations and review appointment history.",
  },
  "/dashboard/medical-records": {
    title: "Medical Records",
    subtitle: "Access clinical histories, diagnoses, and lab documentation.",
  },
  "/dashboard/medical-records/documents": {
    title: "Document Vault",
    subtitle: "Upload, store, and summarize medical reports with AI.",
  },
  "/dashboard/notifications": {
    title: "Notifications & Alerts",
    subtitle: "Stay updated on lab results, appointments, and care alerts.",
  },
  "/dashboard/ai": {
    title: "AI Health Assistant",
    subtitle: "Context-aware AI insights, summary generation, and symptom checking.",
  },
  "/dashboard/patient/prescriptions": {
    title: "Prescriptions & Medications",
    subtitle: "Review active prescriptions, dosages, and pharmacy instructions.",
  },
  "/dashboard/patient/reports": {
    title: "Medical Reports",
    subtitle: "View clinical diagnostic reports and AI-generated health summaries.",
  },
  "/dashboard/settings": {
    title: "Settings & Preferences",
    subtitle: "Configure workspace preferences, security, and notification channels.",
  },
  "/dashboard/abdm": {
    title: "ABDM Integration Hub",
    subtitle: "Ecosystem integration status, component health, and certification roadmap.",
  },
  "/dashboard/abdm/abha": {
    title: "ABHA Health Account",
    subtitle: "Manage your Ayushman Bharat Health Account connection and digital handle.",
  },
  "/dashboard/abdm/consent": {
    title: "Privacy & Consent Management",
    subtitle: "Review, approve, deny, and revoke healthcare record sharing requests.",
  },
  "/dashboard/abdm/facilities": {
    title: "Health Facility Registry (HFR)",
    subtitle: "Discover verified hospitals, clinics, and diagnostic labs across India.",
  },
  "/dashboard/abdm/professionals": {
    title: "Healthcare Professionals Registry (HPR)",
    subtitle: "Search verified practitioners across medical councils and systems of medicine.",
  },
  "/dashboard/abdm/timeline": {
    title: "Unified Health Timeline",
    subtitle: "Chronological timeline merging Velora native records and ABDM-linked external care.",
  },
};

export function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { authenticated, loading, user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    setSidebarCollapsed(window.localStorage.getItem("velora-sidebar-collapsed") === "true");
  }, []);

  function toggleSidebar() {
    setSidebarCollapsed((collapsed) => {
      window.localStorage.setItem("velora-sidebar-collapsed", String(!collapsed));
      return !collapsed;
    });
  }

  const meta = useMemo(() => pageMeta[pathname] ?? pageMeta["/dashboard"], [pathname]);

  useEffect(() => {
    if (!loading && !authenticated) {
      router.replace("/login");
    }
  }, [authenticated, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-sm text-slate-300 shadow-xl backdrop-blur-md">
          <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
          Loading your healthcare workspace…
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
              <CardTitle>Authentication Required</CardTitle>
            </div>
            <CardDescription>Please sign in to access your health portal.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/login")} className="w-full">
              Sign In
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
            <CardTitle>Permission Denied</CardTitle>
            <CardDescription>Your account role does not have access to this portal.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar Navigation */}
      <aside className={`hidden lg:flex shrink-0 flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-3 sticky top-0 h-screen overflow-y-auto transition-[width] duration-200 ${sidebarCollapsed ? "w-[76px]" : "w-72 p-5"}`}>
        {/* Brand Header */}
        <div className="mb-6 flex items-center justify-between pb-4 border-b border-slate-200/60 dark:border-slate-800/60">
          <div className={`flex min-w-0 items-center ${sidebarCollapsed ? "justify-center" : "gap-3"}`}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-600 to-cyan-500 text-white shadow-md shadow-teal-500/20">
              <HeartPulse className="h-6 w-6" />
            </div>
            {!sidebarCollapsed && <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                Velora<span className="text-teal-500">Health</span>
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Care Portal v2.0
              </p>
            </div>}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={toggleSidebar} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 space-y-1">
          <DashboardNav collapsed={sidebarCollapsed} />
        </div>

        {/* Sidebar Footer User Card */}
        <div className="mt-auto pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between"} rounded-xl bg-slate-100/70 dark:bg-slate-800/60 p-3`}>
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-400 font-semibold text-sm">
                {user.full_name?.charAt(0) ?? "U"}
              </div>
              {!sidebarCollapsed && <div className="truncate">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {user.full_name}
                </p>
                <p className="truncate text-[10px] font-medium text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                  {user.role}
                </p>
              </div>}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={async () => {
                await logout();
                router.replace("/login");
              }}
              title="Sign Out"
              aria-label="Sign out"
              className="text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <DashboardHeader title={meta.title} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <DashboardBreadcrumbs />
          </div>
          <div className="space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
