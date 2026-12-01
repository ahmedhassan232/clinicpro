/**
 * @clinicpro/types — shared API contract types.
 * The API is the source of truth; these types mirror its responses.
 */

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TenantContext {
  userId: string;
  clinicId: string | null;
  branchIds: string[];
  roles: string[];
  permissions: string[];
  isPlatformAdmin: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  isActive: boolean;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tenant: TenantContext;
}

export interface ClinicDto {
  id: string;
  name: string;
  nameAr: string | null;
  slug: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  governorate: string | null;
  city: string | null;
  logoUrl: string | null;
  status: string;
  createdAt: string;
}

export interface BranchDto {
  id: string;
  clinicId: string;
  name: string;
  nameAr: string | null;
  phone: string | null;
  address: string | null;
  governorate: string | null;
  city: string | null;
  isActive: boolean;
  workingHours: unknown;
  createdAt: string;
}

export interface PatientDto {
  id: string;
  clinicId: string;
  branchId: string | null;
  mrn: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  governorate: string | null;
  city: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  allergies: string | null;
  chronicConditions: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DoctorDto {
  id: string;
  clinicId: string;
  userId: string | null;
  fullName: string;
  title: string | null;
  phone: string | null;
  email: string | null;
  consultationFee: string | null;
  durationMinutes: number;
  isActive: boolean;
  specialties: Array<{ id: string; name: string; nameAr: string | null }>;
  branches: Array<{ id: string; name: string }>;
  createdAt: string;
}

export interface AppointmentDto {
  id: string;
  clinicId: string;
  branchId: string | null;
  patientId: string;
  doctorId: string | null;
  serviceId: string | null;
  startsAt: string;
  endsAt: string;
  status: string;
  reason: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceDto {
  id: string;
  clinicId: string;
  branchId: string | null;
  patientId: string | null;
  number: string;
  status: string;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paidAmount: string;
  balance: string;
  currency: string;
  issuedAt: string;
  createdAt: string;
}

export interface PlanDto {
  id: string;
  name: string;
  nameAr: string | null;
  description: string | null;
  monthlyPrice: string;
  annualPrice: string;
  maxUsers: number;
  maxBranches: number;
  maxDoctors: number;
  storageMb: number;
  isActive: boolean;
  sortOrder: number;
}
