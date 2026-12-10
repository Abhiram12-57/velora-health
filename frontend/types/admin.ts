export type SystemRole = "ADMIN" | "DOCTOR" | "PATIENT";

export interface Permission {
  id: string;
  name: string;
  description: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: SystemRole;
  status: "active" | "disabled" | "pending";
  createdAt: string;
  verified?: boolean;
  doctorId?: number;
  specialization?: string;
  qualification?: string;
  medicalLicenseNumber?: string;
  hospitalName?: string | null;
}

export interface AnalyticsSummary {
  totalUsers: number;
  activeUsers: number;
  appointmentsThisMonth: number;
  recordsCreated: number;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
  status: "success" | "warning" | "failed";
}

export interface SystemSetting {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface SupportTicketSummary {
  id: string;
  subject: string;
  requester: string;
  status: "open" | "pending" | "resolved";
  createdAt: string;
}

export interface DashboardMetric {
  id: string;
  label: string;
  value: number;
  description: string;
}

export interface UserFilter {
  searchTerm: string;
  role: "all" | SystemRole;
  status: "all" | AdminUser["status"];
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminNotification {
  id: string;
  title: string;
  channel: "in-app" | "email" | "sms" | "push";
  audience: "all" | SystemRole;
  status: "draft" | "scheduled" | "sent";
  createdAt: string;
}

export interface AdminAppointment {
  id: string;
  patientName: string;
  doctorName: string;
  scheduledAt: string;
  status: "scheduled" | "completed" | "cancelled" | "pending";
}

export interface AdminMedicalRecord {
  id: string;
  title: string;
  patientName: string;
  doctorName: string;
  status: "active" | "reviewed" | "pending";
  createdAt: string;
}
