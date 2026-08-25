import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { InboxMessage } from "@/types/notification";

interface InboxCardProps {
  message: InboxMessage;
}

export function InboxCard({ message }: Readonly<InboxCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={message.subject}>
      <CardHeader>
        <CardTitle>{message.subject}</CardTitle>
        <CardDescription>{message.sender} • {message.createdAt}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p>{message.preview}</p>
        <p className="mt-2 font-medium text-foreground">Unread: {message.unread ? "yes" : "no"}</p>
      </CardContent>
    </Card>
  );
}
