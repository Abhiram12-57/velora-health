import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Diagnosis } from "@/types/medical-record";

interface DiagnosisCardProps {
  diagnosis: Diagnosis;
}

export function DiagnosisCard({ diagnosis }: Readonly<DiagnosisCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={`${diagnosis.title} diagnosis`}>
      <CardHeader>
        <CardTitle>{diagnosis.title}</CardTitle>
        <CardDescription>{diagnosis.diagnosedOn}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{diagnosis.description}</p>
        <p>Severity: {diagnosis.severity}</p>
        <p className="font-medium text-foreground">Status: {diagnosis.status}</p>
      </CardContent>
    </Card>
  );
}
