import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Announcement } from "@/types/notification";

interface AnnouncementCardProps {
  announcement: Announcement;
}

export function AnnouncementCard({ announcement }: Readonly<AnnouncementCardProps>) {
  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={announcement.title}>
      <CardHeader>
        <CardTitle>{announcement.title}</CardTitle>
        <CardDescription>{announcement.createdAt}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p>{announcement.body}</p>
        <p className="mt-2 font-medium text-foreground">Audience: {announcement.audience}</p>
      </CardContent>
    </Card>
  );
}
