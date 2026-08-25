import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { LabResult } from "@/types/medical-record";

interface LabResultCardProps {
  result: LabResult;
}

export function LabResultCard({ result }: Readonly<LabResultCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={`${result.title} lab result`}>
      <CardHeader>
        <CardTitle>{result.title}</CardTitle>
        <CardDescription>{result.category} • {result.collectedOn}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{result.result}</p>
        <p>Reference range: {result.referenceRange}</p>
        <p className="font-medium text-foreground">Status: {result.status}</p>
      </CardContent>
    </Card>
  );
}
