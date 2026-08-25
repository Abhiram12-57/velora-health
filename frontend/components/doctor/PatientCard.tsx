import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { DoctorPatient } from "@/types/doctor";

interface PatientCardProps {
  patient: DoctorPatient;
}

export function PatientCard({ patient }: Readonly<PatientCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{patient.fullName}</CardTitle>
        <CardDescription>{patient.status}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{patient.email}</p>
        <p className="font-medium text-foreground">Last visit: {patient.lastVisit}</p>
      </CardContent>
    </Card>
  );
}
