import type { Notification } from "@/types/notification";
import { NotificationCard } from "./NotificationCard";

interface NotificationListProps {
  notifications: Notification[];
  onMarkRead?: (id: string) => void;
}

export function NotificationList({ notifications, onMarkRead }: Readonly<NotificationListProps>) {
  return (
    <div className="grid gap-4" role="list" aria-label="Notifications list">
      {notifications.map((notification) => (
        <div key={notification.id} role="listitem">
          <NotificationCard notification={notification} onMarkRead={onMarkRead} />
        </div>
      ))}
    </div>
  );
}
