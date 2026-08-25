export interface Doctor {
  id: string;
  fullName: string;
  specialty: string;
  email: string;
  phone?: string;
  officeLocation?: string;
  availability?: string;
  createdAt: string;
}

export interface DoctorPatient {
  id: string;
  fullName: string;
  email: string;
  status: "stable" | "review" | "monitoring";
  lastVisit: string;
}

export interface DoctorSchedule {
  id: string;
  day: string;
  timeRange: string;
  location: string;
  note?: string;
}

export interface Consultation {
  id: string;
  title: string;
  patientName: string;
  scheduledFor: string;
  summary: string;
  status: "scheduled" | "completed" | "pending";
}
