import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Doctor } from "@/types/doctor";

interface DoctorSummaryCardProps {
  doctor: Doctor;
}

export function DoctorSummaryCard({ doctor }: Readonly<DoctorSummaryCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>Doctor summary</CardTitle>
        <CardDescription>Clinical workspace placeholder</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{doctor.fullName} is configured as an active care provider in the secure workspace.</p>
        <p>Doctor-focused views will be connected to the shared doctor API layer as the module expands.</p>
      </CardContent>
    </Card>
  );
}
