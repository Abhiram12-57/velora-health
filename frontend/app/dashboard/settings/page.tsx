import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function SettingsPage() {
  return (
    <DashboardShell
      title="Settings"
      subtitle="Workspace settings and preferences will be grouped here as the dashboard grows."
    >
      <div className="rounded-xl border border-dashed border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground">
        Settings and configuration placeholders will appear here.
      </div>
    </DashboardShell>
  );
}
