import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Consultation } from "@/types/doctor";

interface ConsultationCardProps {
  consultation: Consultation;
}

export function ConsultationCard({ consultation }: Readonly<ConsultationCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{consultation.title}</CardTitle>
        <CardDescription>{consultation.patientName} • {consultation.scheduledFor}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{consultation.summary}</p>
        <p className="font-medium text-foreground">Status: {consultation.status}</p>
      </CardContent>
    </Card>
  );
}
