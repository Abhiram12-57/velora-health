import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Prescription } from "@/types/patient";

interface PrescriptionCardProps {
  prescription: Prescription;
}

export function PrescriptionCard({ prescription }: Readonly<PrescriptionCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{prescription.medicationName}</CardTitle>
        <CardDescription>{prescription.dosage} • {prescription.frequency}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{prescription.instructions}</p>
        <p className="font-medium text-foreground">Prescribed on: {prescription.prescribedOn}</p>
        <p className="font-medium text-foreground">Status: {prescription.status}</p>
      </CardContent>
    </Card>
  );
}
