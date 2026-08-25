import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DoctorSchedule } from "@/types/doctor";

interface ScheduleCardProps {
  schedule: DoctorSchedule;
}

export function ScheduleCard({ schedule }: Readonly<ScheduleCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{schedule.day}</CardTitle>
        <CardDescription>{schedule.timeRange}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>Location: {schedule.location}</p>
        {schedule.note ? <p>{schedule.note}</p> : null}
      </CardContent>
    </Card>
  );
}
