export interface ClinicSummary {
  id: string;
  name: string;
  nameAr: string | null;
  phone?: string | null;
  governorate?: string | null;
}

export interface PatientProfile {
  id: string;
  mrn: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  clinicId: string;
  clinic: ClinicSummary;
}

export interface Appointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  reason: string | null;
  clinic: { id: string; name: string; nameAr: string | null };
  doctor: { id: string; fullName: string } | null;
  branch: { id: string; name: string } | null;
}

export interface Doctor {
  id: string;
  fullName: string;
  title: string | null;
  consultationFee: string | null;
  durationMinutes: number;
  specialties: Array<{ specialty: { id: string; name: string } }>;
}

export interface Slot {
  startsAt: string;
  endsAt: string;
}

export interface Prescription {
  id: string;
  status: string;
  notes: string | null;
  createdAt: string;
  doctor: { fullName: string } | null;
  items: Array<{ id: string; medicationName: string; dosage: string; duration: string | null; instructions: string | null }>;
}

export interface Invoice {
  id: string;
  number: string;
  status: string;
  total: string;
  paidAmount: string;
  balance: string;
  issuedAt: string;
  currency: string;
  items: Array<{ id: string; description: string; quantity: number; unitPrice: string; lineTotal: string }>;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  user: { id: string; fullName: string; email: string };
}
