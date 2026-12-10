"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Calendar, FileText, Search, Settings, User } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const items = [
    { label: "Ask Velora AI Assistant", icon: Bot, href: "/dashboard/ai/chat", category: "AI & Clinical" },
    { label: "View Medical Document Vault", icon: FileText, href: "/dashboard/medical-records/documents", category: "Records" },
    { label: "Schedule Doctor Appointment", icon: Calendar, href: "/dashboard/appointments/book", category: "Appointments" },
    { label: "Patient Profile & Health Details", icon: User, href: "/dashboard/patient/profile", category: "Account" },
    { label: "Appearance & Workspace Settings", icon: Settings, href: "/dashboard/settings", category: "System" },
  ];

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden md:inline-flex items-center justify-between gap-3 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs text-muted-foreground hover:bg-card hover:text-foreground transition shadow-sm"
      >
        <span className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5 text-primary" />
          <span>Quick command search...</span>
        </span>
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-semibold text-muted-foreground">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg bg-card border-border p-4 shadow-2xl rounded-2xl">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Search className="h-4 w-4 text-primary" />
              Velora Command Palette
            </DialogTitle>
          </DialogHeader>

          <Input
            placeholder="Type a command or page name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="text-xs"
            autoFocus
          />

          <div className="mt-3 max-h-64 overflow-y-auto space-y-1">
            {filtered.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">No matching command found.</p>
            ) : (
              filtered.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => handleSelect(item.href)}
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs text-foreground hover:bg-primary/10 hover:text-primary transition text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-primary shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{item.category}</span>
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

