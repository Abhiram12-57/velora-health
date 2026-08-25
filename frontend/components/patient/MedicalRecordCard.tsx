import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MedicalRecord } from "@/types/patient";

interface MedicalRecordCardProps {
  record: MedicalRecord;
}

export function MedicalRecordCard({ record }: Readonly<MedicalRecordCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{record.title}</CardTitle>
        <CardDescription>{record.category} • {record.date}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{record.summary}</p>
        <p className="font-medium text-foreground">Status: {record.status}</p>
      </CardContent>
    </Card>
  );
}
