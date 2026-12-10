import type { AdminAppointment, AdminMedicalRecord, AdminNotification, AdminUser, AnalyticsSummary, AuditLog, DashboardMetric, PaginationInfo, SupportTicketSummary, SystemRole, SystemSetting } from "@/types/admin";
import { apiClient } from "./client";

const emptyPagination: PaginationInfo = { page: 1, pageSize: 10, total: 0, totalPages: 0 };

interface BackendUser { id: number; full_name: string; email: string; role: SystemRole; is_active: boolean; is_verified: boolean; created_at: string; }
interface BackendDoctor extends BackendUser { doctor_id: number; specialization: string; qualification: string; medical_license_number: string; hospital_name?: string | null; }
interface BackendPatient extends BackendUser { patient_id: number; first_name: string; last_name: string; }
interface BackendAppointment { id: number; patient_id: number; patient_name: string; doctor_id: number; doctor_name: string; appointment_date: string; appointment_start: string; status: string; }
interface BackendDashboard { total_users: number; total_patients: number; total_doctors: number; total_appointments: number; appointment_status_counts: Record<string, number>; }

const toAdminUser = (user: BackendUser): AdminUser => ({ id: String(user.id), name: user.full_name, email: user.email, role: user.role, status: user.is_active ? "active" : "disabled", createdAt: user.created_at, verified: user.is_verified });
const pagination = (total: number): PaginationInfo => ({ ...emptyPagination, total, totalPages: Math.ceil(total / emptyPagination.pageSize) });
const toAppointment = (appointment: BackendAppointment): AdminAppointment => ({ id: String(appointment.id), patientName: appointment.patient_name, doctorName: appointment.doctor_name, scheduledAt: `${appointment.appointment_date}T${appointment.appointment_start}`, status: appointment.status === "COMPLETED" ? "completed" : appointment.status === "CANCELLED" ? "cancelled" : appointment.status === "PENDING" ? "pending" : "scheduled" });

export async function getDashboardMetrics(): Promise<DashboardMetric[]> { const data = await apiClient.get<BackendDashboard>("/admin/dashboard"); return [{ id: "users", label: "Total users", value: data.total_users, description: "All registered accounts" }, { id: "patients", label: "Patients", value: data.total_patients, description: "Patient profiles" }, { id: "doctors", label: "Doctors", value: data.total_doctors, description: "Doctor profiles" }, { id: "appointments", label: "Appointments", value: data.total_appointments, description: `Pending: ${data.appointment_status_counts.PENDING ?? 0}, completed: ${data.appointment_status_counts.COMPLETED ?? 0}` }]; }
export async function getUsers(): Promise<{ data: AdminUser[]; pagination: PaginationInfo }> { const data = (await apiClient.get<BackendUser[]>("/admin/users")).map(toAdminUser); return { data, pagination: pagination(data.length) }; }
export async function getDoctors(): Promise<{ data: AdminUser[]; pagination: PaginationInfo }> {
  const data = (await apiClient.get<BackendDoctor[]>("/admin/doctors")).map((doctor): AdminUser => ({
    ...toAdminUser(doctor),
    doctorId: doctor.doctor_id,
    specialization: doctor.specialization,
    qualification: doctor.qualification,
    medicalLicenseNumber: doctor.medical_license_number,
    hospitalName: doctor.hospital_name,
  }));
  return { data, pagination: pagination(data.length) };
}
export async function updateDoctorVerification(doctorId: number, isVerified: boolean): Promise<void> {
  await apiClient.patch(`/admin/doctors/${doctorId}/verification`, { is_verified: isVerified });
}
export async function getPatients(): Promise<{ data: AdminUser[]; pagination: PaginationInfo }> { const data = (await apiClient.get<BackendPatient[]>("/admin/patients")).map(toAdminUser); return { data, pagination: pagination(data.length) }; }
export async function getAppointments(): Promise<{ data: AdminAppointment[]; pagination: PaginationInfo }> { const data = (await apiClient.get<BackendAppointment[]>("/admin/appointments")).map(toAppointment); return { data, pagination: pagination(data.length) }; }
export async function getMedicalRecords(): Promise<{ data: AdminMedicalRecord[]; pagination: PaginationInfo }> { return { data: [], pagination: emptyPagination }; }
export async function getNotifications(): Promise<{ data: AdminNotification[]; pagination: PaginationInfo }> { return { data: [], pagination: emptyPagination }; }
export async function getSupportTickets(): Promise<{ data: SupportTicketSummary[]; pagination: PaginationInfo }> { return { data: [], pagination: emptyPagination }; }
export async function getAnalytics(): Promise<AnalyticsSummary> { return { totalUsers: 0, activeUsers: 0, appointmentsThisMonth: 0, recordsCreated: 0 }; }
export async function getAuditLogs(): Promise<{ data: AuditLog[]; pagination: PaginationInfo }> { return { data: [], pagination: emptyPagination }; }
export async function getSystemSettings(): Promise<SystemSetting[]> { return []; }
export async function updateSystemSettings(settings: SystemSetting[]): Promise<SystemSetting[]> { return settings; }
export async function updateUserRole(userId: string, role: SystemRole): Promise<void> { void userId; void role; throw new Error("User role changes are not supported."); }
export async function disableUser(userId: string): Promise<void> { await apiClient.patch(`/admin/users/${userId}/status`, { is_active: false }); }
export async function enableUser(userId: string): Promise<void> { await apiClient.patch(`/admin/users/${userId}/status`, { is_active: true }); }
