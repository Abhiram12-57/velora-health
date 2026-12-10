export type UserRole = "ADMIN" | "DOCTOR" | "PATIENT";
export interface PatientProfile {
  id: number;
  user_id: number;
  date_of_birth: string;
  gender: string;
  blood_group: string;
  height_cm: number;
  weight_kg: number;
  phone: string;
  address: string;
  allergies?: string;
  chronic_conditions?: string;
}
export interface DoctorProfile {
  id: number;
  user_id: number;
  license_number: string;
  specialization: string;
  availability_schedule: Record<string, unknown>;
  consultation_fee: number;
}
export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
  patient_profile?: PatientProfile;
  doctor_profile?: DoctorProfile;
}
export interface LoginCredentials {
  email: string;
  password: string;
}
export interface RegisterCredentials extends LoginCredentials {
  full_name: string;
}
export interface AuthSession {
  user: AuthUser | null;
}
export interface AuthContextValue extends AuthSession {
  authenticated: boolean;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser | null>;
  register: (credentials: RegisterCredentials) => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
}
