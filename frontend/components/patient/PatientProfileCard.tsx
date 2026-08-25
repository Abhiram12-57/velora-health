import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Patient } from "@/types/patient";

interface PatientProfileCardProps {
  patient: Patient;
}

export function PatientProfileCard({ patient }: Readonly<PatientProfileCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{patient.fullName}</CardTitle>
        <CardDescription>Patient profile overview</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
        <div>
          <p className="font-medium text-foreground">Email</p>
          <p>{patient.email}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Phone</p>
          <p>{patient.phone ?? "Not provided"}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Date of birth</p>
          <p>{patient.dateOfBirth ?? "Not provided"}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Blood type</p>
          <p>{patient.bloodType ?? "Not provided"}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Allergies</p>
          <p>{patient.allergies?.join(", ") ?? "None listed"}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Emergency contact</p>
          <p>{patient.emergencyContact ?? "Not provided"}</p>
        </div>
      </CardContent>
    </Card>
  );
}
