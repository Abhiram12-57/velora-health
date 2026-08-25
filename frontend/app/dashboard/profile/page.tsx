import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function ProfilePage() {
  return (
    <DashboardShell
      title="Profile"
      subtitle="A profile workspace placeholder for future account details and preferences."
    >
      <div className="rounded-xl border border-dashed border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground">
        Profile information and account management will appear here.
      </div>
    </DashboardShell>
  );
}
