export type AppointmentStatus = "PENDING" | "CONFIRMED" | "CHECKED_IN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type AppointmentType = "IN_PERSON" | "ONLINE";

export interface Appointment {
  id: string;
  title: string;
  patientName: string;
  doctorName: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  type: AppointmentType;
  location?: string;
}

export interface TimeSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  available: boolean;
}

export interface DoctorAvailability {
  doctorId: string;
  doctorName: string;
  slots: TimeSlot[];
}

export interface BookingRequest {
  doctorId: number;
  appointmentDate: string;
  appointmentStart: string;
  meetingType: AppointmentType;
  reason: string;
  symptoms?: string;
}

export type AppointmentHistory = Appointment;
