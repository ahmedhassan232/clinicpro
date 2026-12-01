export interface ClinicMembership {
  clinicId: string | null;
  clinicName?: string | null;
  permissions: string[];
  roles: string[];
  branches: Array<{ id: string; name: string }>;
}

export interface Me {
  user: { id: string; fullName: string; email: string };
  tenant: ClinicMembership | null;
  doctor: { id: string; fullName: string; clinicId: string } | null;
}

export interface Appointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  reason: string | null;
  patient: { id: string; fullName: string; mrn: string; phone: string | null };
  doctor: { id: string; fullName: string } | null;
}

export interface PatientRecord {
  id: string;
  mrn: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  allergies: string | null;
  chronicConditions: string | null;
  bloodType: string | null;
}

export interface Encounter {
  id: string;
  createdAt: string;
  status: string;
  chiefComplaint: string | null;
  examinationFindings: string | null;
  treatmentPlan: string | null;
  doctor: { fullName: string } | null;
}
