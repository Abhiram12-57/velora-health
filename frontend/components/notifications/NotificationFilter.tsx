import type { NotificationFilter as NotificationFilterModel } from "@/types/notification";

interface NotificationFilterProps {
  value: NotificationFilterModel;
  onChange: (value: NotificationFilterModel) => void;
}

export function NotificationFilter({ value, onChange }: Readonly<NotificationFilterProps>) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/80 p-4 md:flex-row" aria-label="Notification filters">
      <label className="text-sm font-medium text-foreground" htmlFor="notification-status-filter">
        Status
        <select id="notification-status-filter" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={value.status} onChange={(event) => onChange({ ...value, status: event.target.value as NotificationFilterModel["status"] })} aria-label="Filter by notification status">
          <option value="all">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <label className="text-sm font-medium text-foreground" htmlFor="notification-type-filter">
        Type
        <select id="notification-type-filter" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={value.type} onChange={(event) => onChange({ ...value, type: event.target.value as NotificationFilterModel["type"] })} aria-label="Filter by notification type">
          <option value="all">All</option>
          <option value="info">Info</option>
          <option value="reminder">Reminder</option>
          <option value="alert">Alert</option>
          <option value="system">System</option>
          <option value="message">Message</option>
        </select>
      </label>
      <label className="flex-1 text-sm font-medium text-foreground" htmlFor="notification-search-filter">
        Search
        <input id="notification-search-filter" className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm" value={value.searchTerm} onChange={(event) => onChange({ ...value, searchTerm: event.target.value })} aria-label="Search notifications" />
      </label>
    </section>
  );
}
