"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, CalendarDays, FileText, FolderKanban, LayoutGrid, Settings, ShieldCheck, UserCircle2, Users } from "lucide-react";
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
    href: "/dashboard/patient",
    label: "Patient",
    icon: FolderKanban,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/doctor",
    label: "Doctor",
    icon: Users,
    roles: ["DOCTOR"] as const,
  },
  {
    href: "/dashboard/doctor/patients",
    label: "Patients",
    icon: Users,
    roles: ["DOCTOR"] as const,
  },
  {
    href: "/dashboard/doctor/schedule",
    label: "Schedule",
    icon: FileText,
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
  { href: "/dashboard/admin", label: "Admin", icon: ShieldCheck, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/users", label: "Users", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/doctors", label: "Doctors", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/patients", label: "Patients", icon: Users, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/appointments", label: "Appointments", icon: CalendarDays, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/medical-records", label: "Medical Records", icon: FileText, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/notifications", label: "Notifications", icon: Bell, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/support", label: "Support", icon: FileText, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/analytics", label: "Analytics", icon: LayoutGrid, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/audit-log", label: "Audit Log", icon: FileText, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/settings", label: "Settings", icon: Settings, roles: ["ADMIN"] as const },
  { href: "/dashboard/admin/ai", label: "AI Management", icon: ShieldCheck, roles: ["ADMIN"] as const },
  {
    href: "/dashboard/notifications",
    label: "Notifications",
    icon: Bell,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
  {
    href: "/dashboard/ai",
    label: "AI",
    icon: FileText,
    roles: ["PATIENT", "DOCTOR"] as const,
  },
  {
    href: "/dashboard/patient/prescriptions",
    label: "Prescriptions",
    icon: FileText,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/patient/reports",
    label: "Reports",
    icon: FileText,
    roles: ["PATIENT"] as const,
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
    roles: ["ADMIN", "DOCTOR", "PATIENT"] as const,
  },
] as const;

export function DashboardNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <nav aria-label="Dashboard navigation" className="flex flex-col gap-2">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
        onClick={onNavigate}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to site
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
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
