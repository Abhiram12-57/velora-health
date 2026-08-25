import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Appointment } from "@/types/appointment";

interface AppointmentCardProps {
  appointment: Appointment;
}

export function AppointmentCard({ appointment }: Readonly<AppointmentCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{appointment.title}</CardTitle>
        <CardDescription>{appointment.type} • {appointment.startsAt}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>Patient: {appointment.patientName}</p>
        <p>Doctor: {appointment.doctorName}</p>
        <p>Time: {appointment.startsAt} to {appointment.endsAt}</p>
        <p className="font-medium text-foreground">Status: {appointment.status}</p>
      </CardContent>
    </Card>
  );
}
