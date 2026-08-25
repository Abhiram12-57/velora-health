import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, ClipboardList, ShieldCheck } from "lucide-react";

const highlights = [
  {
    title: "Appointments",
    description: "Review upcoming visits and care coordination tasks.",
    icon: CalendarDays,
  },
  {
    title: "Clinical Notes",
    description: "Keep medical records and treatment plans in view.",
    icon: ClipboardList,
  },
  {
    title: "Security",
    description: "Protect access to sensitive patient data at every step.",
    icon: ShieldCheck,
  },
] as const;

export function DashboardOverview() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {highlights.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title} className="border-border/70 bg-card/70">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                The dashboard foundation is ready for deeper workflow modules.
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
