"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, HeartPulse, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CommandMenu } from "@/components/dashboard/CommandMenu";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";

export function DashboardHeader({ title }: { title: string }) {
  const { user, logout } = useAuth();
  const { data: notifications } = useNotifications();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const unreadCount = notifications?.filter((n) => n.status === "unread").length ?? 0;

  async function handleLogout(): Promise<void> {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card/85 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-4">
        {/* Left Side: Mobile Menu Trigger & Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="lg:hidden text-foreground" aria-label="Open navigation menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-card border-border">
              <SheetHeader className="border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <HeartPulse className="h-5 w-5" />
                  </div>
                  <SheetTitle className="text-left font-bold text-foreground">Velora Health</SheetTitle>
                </div>
              </SheetHeader>
              <div className="p-4">
                <DashboardNav onNavigate={() => setOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="truncate">
            <h2 className="text-base font-bold text-foreground truncate">{title}</h2>
          </div>
        </div>

        {/* Center: Command Search Menu */}
        <CommandMenu />

        {/* Right Side Controls: Theme, Notifications, Profile, Sign Out */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notifications Button */}
          <Link href="/dashboard/notifications" title="Care Alerts & Notifications">
            <Button variant="outline" size="icon-sm" className="relative rounded-full border-border text-muted-foreground hover:text-primary">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-slate-950 ring-2 ring-card">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>
          </Link>

          {/* User Profile Pill */}
          <Link href="/dashboard/profile">
            <div className="flex items-center gap-2.5 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs text-foreground hover:border-primary/40 transition">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary font-bold text-xs">
                {user?.full_name?.charAt(0) ?? "U"}
              </div>
              <span className="font-semibold hidden sm:inline">{user?.full_name ?? "Signed in"}</span>
            </div>
          </Link>

          {/* Sign Out Button */}
          <Button variant="ghost" size="sm" onClick={() => void handleLogout()} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 text-xs">
            <LogOut className="h-4 w-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
