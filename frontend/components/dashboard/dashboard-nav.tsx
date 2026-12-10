"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bot, CalendarDays, FileText, LayoutGrid, Settings, ShieldCheck, UserCircle2, Users, ClipboardList, Stethoscope } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { hasRole } from "@/lib/auth/guards";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid, roles: ["ADMIN", "DOCTOR", "PATIENT"] as const },
  { href: "/dashboard/ai", label: "Ask Velora", icon: Bot, roles: ["PATIENT", "DOCTOR"] as const },
  { href: "/dashboard/appointments", label: "Appointments", icon: CalendarDays, roles: ["PATIENT", "DOCTOR"] as const },
  { href: "/dashboard/medical-records", label: "Health records", icon: FileText, roles: ["PATIENT", "DOCTOR"] as const },
  { href: "/dashboard/profile", label: "My profile", icon: UserCircle2, roles: ["PATIENT"] as const },
  { href: "/dashboard/doctor/profile", label: "Professional profile", icon: UserCircle2, roles: ["DOCTOR"] as const },
  { href: "/dashboard/doctor/patients", label: "My patients", icon: Users, roles: ["DOCTOR"] as const },
  { href: "/dashboard/doctor/consultations", label: "Consultations", icon: ClipboardList, roles: ["DOCTOR"] as const },
  { href: "/dashboard/admin", label: "Admin control", icon: ShieldCheck, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/users", label: "Users", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/doctors", label: "Clinician review", icon: Stethoscope, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/appointments", label: "All appointments", icon: CalendarDays, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/audit-log", label: "Audit log", icon: ClipboardList, roles: ["ADMIN"] as const },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["ADMIN"] as const },
] as const;

export function DashboardNav({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-1.5">
      <Link
        href="/"
        className={cn("mb-1 flex items-center rounded-xl py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800", collapsed ? "justify-center px-0" : "gap-2 px-3")}
        onClick={onNavigate}
        title={collapsed ? "Back to site" : undefined}
        aria-label={collapsed ? "Back to site" : undefined}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {!collapsed && "Back to site"}
      </Link>
      {navItems.map((item) => {
        if (!hasRole(user, item.roles)) return null;
        const Icon = item.icon;
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center rounded-xl py-2 text-xs font-semibold transition",
              collapsed ? "justify-center px-0" : "gap-2.5 px-3",
              active ? "bg-primary font-bold text-primary-foreground shadow-md" : "text-muted-foreground hover:bg-muted hover:text-foreground",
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
