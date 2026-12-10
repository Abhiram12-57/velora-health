"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ArrowLeft, Bell, Building2, CalendarDays, FileText, FolderKanban, Globe2, LayoutGrid, Lock, Settings, ShieldCheck, UserCircle2, Users, Bot, HeartPulse, FlaskConical } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { hasRole } from "@/lib/auth/guards";
import { cn } from "@/lib/utils";

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutGrid,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/profile",
    label: "Profile",
    icon: UserCircle2,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/abdm",
    label: "ABDM Hub & ABHA",
    icon: Globe2,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/abdm/consent",
    label: "ABDM Consents",
    icon: Lock,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/privacy",
    label: "Privacy & Security",
    icon: ShieldCheck,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/abdm/timeline",
    label: "Unified Timeline",
    icon: Activity,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/patient",
    label: "Patient Workspace",
    icon: FolderKanban,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/doctor",
    label: "Doctor Portal",
    icon: Users,
    roles: ["DOCTOR"] as const,
  },
  {
    href: "/dashboard/doctor/patients",
    label: "Assigned Patients",
    icon: Users,
    roles: ["DOCTOR"] as const,
  },
  {
    href: "/dashboard/doctor/consultations",
    label: "Consultations",
    icon: FileText,
    roles: ["DOCTOR"] as const,
  },
  {
    href: "/dashboard/appointments",
    label: "Appointments",
    icon: CalendarDays,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/medical-records",
    label: "Medical Records",
    icon: FileText,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/medical-records/documents",
    label: "Document Vault",
    icon: FileText,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/medical-records/biomarkers",
    label: "Lab Biomarkers",
    icon: Activity,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/patient/prescriptions",
    label: "Prescriptions",
    icon: FileText,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/abdm/facilities",
    label: "Facility Registry",
    icon: Building2,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/abdm/professionals",
    label: "Doctor Registry",
    icon: Users,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/ai",
    label: "AI Assistant",
    icon: Bot,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/mental-wellness",
    label: "Mental Wellness",
    icon: HeartPulse,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/research",
    label: "Clinical Trials",
    icon: FlaskConical,
    roles: ["ADMIN", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/notifications",
    label: "Notifications",
    icon: Bell,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  { href: "/dashboard/admin", label: "Admin Control", icon: ShieldCheck, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/users", label: "Users List", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/doctors", label: "Doctors List", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/patients", label: "Patients List", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/appointments", label: "All Appointments", icon: CalendarDays, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/medical-records", label: "All Records", icon: FileText, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/analytics", label: "System Analytics", icon: LayoutGrid, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/audit-log", label: "Audit Logs", icon: FileText, roles: ["ADMIN"] as const },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
] as const;

export function DashboardNav({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1.5">
      <Link
        href="/"
        className={`flex items-center rounded-xl py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition mb-1 ${collapsed ? "justify-center px-0" : "gap-2 px-3"}`}
        onClick={onNavigate}
        title={collapsed ? "Back to Site" : undefined}
        aria-label={collapsed ? "Back to Site" : undefined}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Site
      </Link>
      {navItems.map((item) => {
        const Icon = item.icon;
        const visible = hasRole(user, item.roles);
        if (!visible) return null;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              `flex items-center rounded-xl py-2 text-xs font-semibold transition ${collapsed ? "justify-center px-0" : "gap-2.5 px-3"}`,
              active
                ? "bg-primary text-primary-foreground shadow-md font-bold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            onClick={onNavigate}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && item.label}
          </Link>
        );
      })}
    </nav>
  );
}
