import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function DashboardPage() {
  return (
    <DashboardShell
      title="Your health"
      subtitle="Your care information, in one place."
    >
      <DashboardOverview />
    </DashboardShell>
  );
}
