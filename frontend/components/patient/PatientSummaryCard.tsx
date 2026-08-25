import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Patient } from "@/types/patient";

interface PatientSummaryCardProps {
  patient: Patient;
}

export function PatientSummaryCard({ patient }: Readonly<PatientSummaryCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>Patient summary</CardTitle>
        <CardDescription>Care summary placeholder</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{patient.fullName} is listed as an active patient in the platform.</p>
        <p>Profile and record sections will be populated through the shared patient API layer.</p>
      </CardContent>
    </Card>
  );
}
