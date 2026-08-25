"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";

const breadcrumbMap: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/profile": "Profile",
  "/dashboard/settings": "Settings",
};

export function DashboardBreadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.slice(0, 2).map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    return { href, label: breadcrumbMap[href] ?? segment.replace(/-/g, " ") };
  });

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Link href="/dashboard" className="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-muted hover:text-foreground">
        <Home className="h-4 w-4" />
        <span className="sr-only">Dashboard home</span>
      </Link>
      {breadcrumbs.length > 0 ? <ChevronRight className="h-4 w-4" /> : null}
      {breadcrumbs.map((crumb, index) => (
        <div key={crumb.href} className="flex items-center gap-2">
          {index > 0 ? <ChevronRight className="h-4 w-4" /> : null}
          <Link href={crumb.href} className="rounded-md px-2 py-1 capitalize hover:bg-muted hover:text-foreground">
            {crumb.label}
          </Link>
        </div>
      ))}
    </nav>
  );
}
