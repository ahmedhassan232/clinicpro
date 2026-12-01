/**
 * @clinicpro/validation — Zod schemas shared between Web forms and API docs.
 * The API additionally enforces class-validator DTOs at runtime.
 */
import { z } from 'zod';

export const EGYPT_PHONE = /^01[0-9]{9}$/;

export const registerSchema = z.object({
  fullName: z.string().min(3, 'الاسم يجب أن يكون 3 أحرف على الأقل').max(120),
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  phone: z.string().regex(EGYPT_PHONE, 'رقم الهاتف المصري غير صحيح (11 رقمًا يبدأ بـ 01)').optional(),
  password: z.string().min(8, 'كلمة المرور 8 أحرف على الأقل').max(128),
});

export const loginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

export const createClinicSchema = z.object({
  name: z.string().min(2).max(160),
  nameAr: z.string().max(160).optional(),
  email: z.string().email().optional(),
  phone: z.string().regex(EGYPT_PHONE).optional(),
  address: z.string().max(500).optional(),
  governorate: z.string().max(80).optional(),
  city: z.string().max(120).optional(),
  planId: z.string().cuid().optional(),
});

export const createBranchSchema = z.object({
  name: z.string().min(2).max(160),
  nameAr: z.string().max(160).optional(),
  phone: z.string().regex(EGYPT_PHONE).optional(),
  address: z.string().max(500).optional(),
  governorate: z.string().max(80).optional(),
  city: z.string().max(120).optional(),
  workingHours: z.record(z.unknown()).optional(),
});

export const createPatientSchema = z.object({
  fullName: z.string().min(3).max(160),
  dateOfBirth: z.string().datetime().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  nationalId: z.string().max(32).optional(),
  phone: z.string().regex(EGYPT_PHONE).optional(),
  email: z.string().email().optional(),
  address: z.string().max(500).optional(),
  governorate: z.string().max(80).optional(),
  city: z.string().max(120).optional(),
  branchId: z.string().cuid().optional(),
  emergencyContactName: z.string().max(160).optional(),
  emergencyContactPhone: z.string().regex(EGYPT_PHONE).optional(),
  allergies: z.string().max(1000).optional(),
  chronicConditions: z.string().max(2000).optional(),
  notes: z.string().max(2000).optional(),
});

export const createAppointmentSchema = z.object({
  patientId: z.string().cuid(),
  doctorId: z.string().cuid().optional(),
  branchId: z.string().cuid().optional(),
  serviceId: z.string().cuid().optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  reason: z.string().max(1000).optional(),
  notes: z.string().max(2000).optional(),
});

export const createInvoiceSchema = z.object({
  patientId: z.string().cuid().optional(),
  branchId: z.string().cuid().optional(),
  appointmentId: z.string().cuid().optional(),
  discount: z.number().min(0).default(0),
  taxRate: z.number().min(0).max(100).default(0),
  notes: z.string().max(2000).optional(),
  items: z
    .array(
      z.object({
        serviceId: z.string().cuid().optional(),
        description: z.string().min(1).max(300),
        quantity: z.number().int().min(1).default(1),
        unitPrice: z.number().min(0),
      }),
    )
    .min(1),
});

export const createPaymentSchema = z.object({
  invoiceId: z.string().cuid(),
  amount: z.number().positive(),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'CARD', 'ONLINE', 'OTHER']),
  cashboxId: z.string().cuid().optional(),
  reference: z.string().max(120).optional(),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().min(8).max(120).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateClinicInput = z.infer<typeof createClinicSchema>;
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
