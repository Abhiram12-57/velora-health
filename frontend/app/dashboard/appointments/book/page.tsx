"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { useRouter } from "next/navigation";
import { BookingForm } from "@/components/appointments/BookingForm";

export default function BookAppointmentPage() {
  const router = useRouter();
  return (
    <DashboardShell title="Book Appointment" subtitle="Choose a real available time with a doctor.">
      <BookingForm onBooked={() => router.push("/dashboard/appointments/upcoming")} />
    </DashboardShell>
  );
}
