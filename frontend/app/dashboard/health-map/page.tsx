import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { HealthMapScreen } from "@/components/dashboard/HealthMapScreen";

export default function HealthMapPage() {
  return <DashboardShell title="Human Health Map" subtitle="Explore general health information by body region."><HealthMapScreen/></DashboardShell>;
}
