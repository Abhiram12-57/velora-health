import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SupportTicket } from "@/types/notification";

interface SupportTicketCardProps {
  ticket: SupportTicket;
}

export function SupportTicketCard({ ticket }: Readonly<SupportTicketCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={ticket.title}>
      <CardHeader>
        <CardTitle>{ticket.title}</CardTitle>
        <CardDescription>{ticket.createdAt}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>Status: {ticket.status}</p>
        <p>Priority: {ticket.priority}</p>
      </CardContent>
    </Card>
  );
}
