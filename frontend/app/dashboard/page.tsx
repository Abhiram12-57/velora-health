import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function DashboardPage() {
  return (
    <DashboardShell
      title="Welcome back"
      subtitle="Your care workspace is ready for appointments, records, and coordinated follow-up."
    >
      <DashboardOverview />
    </DashboardShell>
  );
}
