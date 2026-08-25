import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Medication } from "@/types/medical-record";

interface MedicationCardProps {
  medication: Medication;
}

export function MedicationCard({ medication }: Readonly<MedicationCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={`${medication.name} medication`}>
      <CardHeader>
        <CardTitle>{medication.name}</CardTitle>
        <CardDescription>{medication.dosage} • {medication.frequency}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>Prescribed: {medication.prescribedOn}</p>
        <p>{medication.instructions}</p>
        <p className="font-medium text-foreground">Status: {medication.status}</p>
      </CardContent>
    </Card>
  );
}
