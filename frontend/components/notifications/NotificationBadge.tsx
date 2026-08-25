interface NotificationBadgeProps {
  count: number;
}

export function NotificationBadge({ count }: Readonly<NotificationBadgeProps>) {
  return (
    <span className="inline-flex w-fit rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-medium uppercase tracking-wide text-foreground" aria-label={`${count} notifications`}>
      {count} unread
    </span>
  );
}
