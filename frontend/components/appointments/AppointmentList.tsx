import type { Appointment } from "@/types/appointment";
import { AppointmentCard } from "@/components/appointments/AppointmentCard";

interface AppointmentListProps {
  appointments: Appointment[];
}

export function AppointmentList({ appointments }: Readonly<AppointmentListProps>) {
  return (
    <div className="grid gap-4" role="list" aria-label="Appointments list">
      {appointments.map((appointment) => (
        <div key={appointment.id} role="listitem">
          <AppointmentCard appointment={appointment} />
        </div>
      ))}
    </div>
  );
}
