import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Doctor } from "@/types/doctor";

interface DoctorProfileCardProps {
  doctor: Doctor;
}

export function DoctorProfileCard({ doctor }: Readonly<DoctorProfileCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>{doctor.fullName}</CardTitle>
        <CardDescription>{doctor.specialty}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
        <div>
          <p className="font-medium text-foreground">Email</p>
          <p>{doctor.email}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Phone</p>
          <p>{doctor.phone ?? "Not provided"}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Office</p>
          <p>{doctor.officeLocation ?? "Not provided"}</p>
        </div>
        <div>
          <p className="font-medium text-foreground">Availability</p>
          <p>{doctor.availability ?? "Not provided"}</p>
        </div>
      </CardContent>
    </Card>
  );
}
