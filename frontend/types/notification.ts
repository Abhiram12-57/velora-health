export type NotificationType = "info" | "reminder" | "alert" | "system" | "message";
export type NotificationPriority = "low" | "medium" | "high";
export type NotificationStatus = "unread" | "read" | "archived";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  status: NotificationStatus;
  createdAt: string;
  channel: string;
}

export interface NotificationPreference {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  channel: "in-app" | "email" | "sms" | "push";
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  audience: "all" | "patients" | "doctors" | "admin";
}

export interface InboxMessage {
  id: string;
  sender: string;
  subject: string;
  preview: string;
  unread: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  title: string;
  status: "open" | "pending" | "resolved";
  createdAt: string;
  priority: NotificationPriority;
}

export interface SupportMessage {
  id: string;
  sender: "user" | "support";
  body: string;
  createdAt: string;
}

export interface Feedback {
  id: string;
  topic: string;
  message: string;
  contactEmail: string;
}

export interface ContactRequest {
  id: string;
  name: string;
  email: string;
  message: string;
}

export interface NotificationFilter {
  status: "all" | NotificationStatus;
  type: "all" | NotificationType;
  searchTerm: string;
}
