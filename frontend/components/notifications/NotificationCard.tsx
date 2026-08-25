import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Notification } from "@/types/notification";

interface NotificationCardProps {
  notification: Notification;
  onMarkRead?: (id: string) => void;
}

export function NotificationCard({ notification, onMarkRead }: Readonly<NotificationCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={notification.title}>
      <CardHeader>
        <CardTitle>{notification.title}</CardTitle>
        <CardDescription>{notification.type} • {notification.priority}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>{notification.message}</p>
        <p>Status: {notification.status}</p>
        <p>Channel: {notification.channel}</p>
        {notification.status === "unread" && onMarkRead ? <button type="button" onClick={() => onMarkRead(notification.id)}>Mark as read</button> : null}
      </CardContent>
    </Card>
  );
}
