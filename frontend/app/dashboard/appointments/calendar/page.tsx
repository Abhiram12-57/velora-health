"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AppointmentCalendar } from "@/components/appointments/AppointmentCalendar";

export default function AppointmentCalendarPage() {
  return (
    <DashboardShell title="Calendar" subtitle="Shared appointment calendar placeholder.">
      <AppointmentCalendar />
    </DashboardShell>
  );
}
