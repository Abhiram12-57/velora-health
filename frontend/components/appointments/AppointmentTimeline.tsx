import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Appointment } from "@/types/appointment";

interface AppointmentTimelineProps {
  appointments: Appointment[];
}

export function AppointmentTimeline({ appointments }: Readonly<AppointmentTimelineProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>Appointment timeline</CardTitle>
        <CardDescription>Shared placeholder timeline for upcoming care steps.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        {appointments.length === 0 ? (
          <p>No appointment timeline items yet.</p>
        ) : (
          appointments.map((appointment) => (
            <div key={appointment.id} className="rounded-lg border border-border/70 p-3">
              <p className="font-medium text-foreground">{appointment.title}</p>
              <p>{appointment.startsAt}</p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
