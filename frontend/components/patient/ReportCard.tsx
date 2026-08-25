import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MedicalReport } from "@/types/patient";

interface ReportCardProps {
  report: MedicalReport;
}

export function ReportCard({ report }: Readonly<ReportCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{report.title}</CardTitle>
        <CardDescription>{report.reportType} • {report.issuedOn}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{report.summary}</p>
        <p className="font-medium text-foreground">Status: {report.status}</p>
      </CardContent>
    </Card>
  );
}
