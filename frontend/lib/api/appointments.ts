import { apiClient } from "./client";
import type { Appointment, BookingRequest, TimeSlot } from "@/types/appointment";
interface BackendAppointment { id: number; doctor_id: number; patient_id: number; appointment_date: string; appointment_start: string; appointment_end: string; status: Appointment["status"]; meeting_type: Appointment["type"]; reason: string; }
interface BackendSlot { start: string; end: string; }
interface BackendDoctor { id: number; display_name?: string; specialization: string; hospital_name?: string | null; }
export interface DoctorOption { id: number; name: string; specialization: string; hospital_name?: string | null; }
const map = (a: BackendAppointment): Appointment => ({ id: String(a.id), title: a.reason, patientName: `Patient #${a.patient_id}`, doctorName: `Doctor #${a.doctor_id}`, startsAt: `${a.appointment_date}T${a.appointment_start}`, endsAt: `${a.appointment_date}T${a.appointment_end}`, status: a.status, type: a.meeting_type });
const list = async (path: string) => (await apiClient.get<BackendAppointment[]>(path)).map(map);
export const getAppointments = () => list("/appointments/me");
export const getUpcomingAppointments = () => list("/appointments/upcoming");
export const getAppointmentHistory = () => list("/appointments/history");
export async function getDoctors(): Promise<DoctorOption[]> {
  const doctors = await apiClient.get<BackendDoctor[]>("/doctors");
  return doctors.map((doctor) => ({
    id: doctor.id,
    name: doctor.display_name || "Clinician profile",
    specialization: doctor.specialization,
    hospital_name: doctor.hospital_name,
  }));
}
export async function getAvailableTimeSlots(doctorId: number, appointmentDate: string): Promise<TimeSlot[]> { const result = await apiClient.get<{ slots: BackendSlot[] }>("/doctor/available-slots", { query: { doctor_id: doctorId, appointment_date: appointmentDate } }); return result.slots.map((slot) => ({ id: slot.start, startsAt: slot.start, endsAt: slot.end, available: true })); }
export async function bookAppointment(request: BookingRequest): Promise<Appointment> { return map(await apiClient.post<BackendAppointment, object>("/appointments", { doctor_id: request.doctorId, appointment_date: request.appointmentDate, appointment_start: request.appointmentStart, meeting_type: request.meetingType, reason: request.reason, symptoms: request.symptoms })); }
export async function cancelAppointment(id: string): Promise<Appointment> { return map(await apiClient.patch<BackendAppointment, object>(`/appointments/${id}/cancel`, { cancellation_reason: "Cancelled by patient" })); }
export async function confirmAppointment(id: string) { return map(await apiClient.patch<BackendAppointment, undefined>(`/appointments/${id}/confirm`, undefined)); }
export async function completeAppointment(id: string) { return map(await apiClient.patch<BackendAppointment, undefined>(`/appointments/${id}/complete`, undefined)); }
