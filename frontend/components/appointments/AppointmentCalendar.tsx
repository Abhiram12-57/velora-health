import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AppointmentCalendar() {
  return (
    <Card className="border-border/70 bg-card/80">
      <CardHeader>
        <CardTitle>Calendar view</CardTitle>
        <CardDescription>Shared placeholder for appointment calendar content.</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p>Calendar UI will be introduced as a later shared foundation step.</p>
      </CardContent>
    </Card>
  );
}
