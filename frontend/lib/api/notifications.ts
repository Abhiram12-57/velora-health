import type { Announcement, ContactRequest, Feedback, InboxMessage, Notification, NotificationPreference, SupportTicket } from "@/types/notification";
import { apiClient } from "./client";

interface BackendNotification {
  id: number;
  title: string;
  message: string;
  type: Notification["type"];
  priority: Notification["priority"];
  is_read: boolean;
  created_at: string;
}

interface BackendNotificationList {
  notifications: BackendNotification[];
  unread_count: number;
}

const mapNotification = (notification: BackendNotification): Notification => ({
  id: String(notification.id),
  title: notification.title,
  message: notification.message,
  type: notification.type,
  priority: notification.priority,
  status: notification.is_read ? "read" : "unread",
  createdAt: notification.created_at,
  channel: "in-app",
});

export async function getNotifications(): Promise<Notification[]> {
  try {
    const result = await apiClient.get<BackendNotificationList>("/notifications");
    return result?.notifications ? result.notifications.map(mapNotification) : [];
  } catch {
    return [];
  }
}

export async function getNotification(id: string): Promise<Notification | null> {
  return (await getNotifications()).find((notification) => notification.id === id) ?? null;
}

export async function markAsRead(id: string): Promise<void> {
  await apiClient.patch<BackendNotification, undefined>(`/notifications/${id}/read`, undefined);
}

export async function markAllAsRead(): Promise<void> {
  await apiClient.patch<void, undefined>("/notifications/read-all", undefined);
}

export async function deleteNotification(id: string): Promise<void> {
  // TODO: connect to backend endpoint when available.
  void id;
}

export async function getAnnouncements(): Promise<Announcement[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}

export async function submitFeedback(feedback: Feedback): Promise<Feedback> {
  // TODO: connect to backend endpoint when available.
  return feedback;
}

export async function submitContactRequest(contact: ContactRequest): Promise<ContactRequest> {
  // TODO: connect to backend endpoint when available.
  return contact;
}

export async function createSupportTicket(ticket: SupportTicket): Promise<SupportTicket> {
  // TODO: connect to backend endpoint when available.
  return ticket;
}

export async function listSupportTickets(): Promise<SupportTicket[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}

export async function getPreferences(): Promise<NotificationPreference[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}

export async function updatePreferences(preferences: NotificationPreference[]): Promise<NotificationPreference[]> {
  // TODO: connect to backend endpoint when available.
  return preferences;
}

export async function getInboxMessages(): Promise<InboxMessage[]> {
  // TODO: connect to backend endpoint when available.
  return [];
}
