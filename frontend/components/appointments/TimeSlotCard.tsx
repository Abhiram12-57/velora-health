import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { TimeSlot } from "@/types/appointment";

interface TimeSlotCardProps {
  slot: TimeSlot;
}

export function TimeSlotCard({ slot }: Readonly<TimeSlotCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{slot.startsAt}</CardTitle>
        <CardDescription>{slot.endsAt}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p>{slot.available ? "Available" : "Unavailable"}</p>
      </CardContent>
    </Card>
  );
}
