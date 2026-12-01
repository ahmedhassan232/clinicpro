/**
 * @clinicpro/shared — constants & helpers shared by web, api and mobile.
 * No business logic that depends on a specific runtime lives here.
 */

export const APP_NAME = 'ClinicPro';
export const APP_TIMEZONE = 'Africa/Cairo';
export const APP_CURRENCY = 'EGP';
export const APP_LOCALE = 'ar-EG';

/** Egyptian mobile numbers: 01xxxxxxxxx (11 digits, starts with 01). */
export const EGYPT_MOBILE_REGEX = /^01[0-9]{9}$/;
/** Backwards-compatible alias used by person-facing DTOs (patients, doctors, staff). */
export const EGYPT_PHONE_REGEX = EGYPT_MOBILE_REGEX;
/** Egyptian landlines: 0 + area code (2-8) + 7-8 digits, e.g. 0223456789. */
export const EGYPT_LANDLINE_REGEX = /^0[2-8][0-9]{7,8}$/;
/** Mobile OR landline — used for clinic/branch contact numbers. */
export const EGYPT_CONTACT_PHONE_REGEX = /^(?:01[0-9]{9}|0[2-8][0-9]{7,8})$/;

/** Egyptian governorates (Arabic + English). */
export const EGYPT_GOVERNORATES = [
  { code: 'CAIRO', ar: 'القاهرة', en: 'Cairo' },
  { code: 'GIZA', ar: 'الجيزة', en: 'Giza' },
  { code: 'ALEXANDRIA', ar: 'الإسكندرية', en: 'Alexandria' },
  { code: 'DAKAHLIA', ar: 'الدقهلية', en: 'Dakahlia' },
  { code: 'RED_SEA', ar: 'البحر الأحمر', en: 'Red Sea' },
  { code: 'SHARQIA', ar: 'الشرقية', en: 'Sharqia' },
  { code: 'MENOUFIA', ar: 'المنوفية', en: 'Menoufia' },
  { code: 'GHARBIA', ar: 'الغربية', en: 'Gharbia' },
  { code: 'BEHEIRA', ar: 'البحيرة', en: 'Beheira' },
  { code: 'ISMAILIA', ar: 'الإسماعيلية', en: 'Ismailia' },
  { code: 'PORT_SAID', ar: 'بورسعيد', en: 'Port Said' },
  { code: 'SUEZ', ar: 'السويس', en: 'Suez' },
  { code: 'NORTH_SINAI', ar: 'شمال سيناء', en: 'North Sinai' },
  { code: 'SOUTH_SINAI', ar: 'جنوب سيناء', en: 'South Sinai' },
  { code: 'FAYOUM', ar: 'الفيوم', en: 'Fayoum' },
  { code: 'BENI_SUEF', ar: 'بني سويف', en: 'Beni Suef' },
  { code: 'MINYA', ar: 'المنيا', en: 'Minya' },
  { code: 'ASSIUT', ar: 'أسيوط', en: 'Assiut' },
  { code: 'SOHAG', ar: 'سوهاج', en: 'Sohag' },
  { code: 'QENA', ar: 'قنا', en: 'Qena' },
  { code: 'LUXOR', ar: 'الأقصر', en: 'Luxor' },
  { code: 'ASWAN', ar: 'أسوان', en: 'Aswan' },
  { code: 'MATROUH', ar: 'مطروح', en: 'Matrouh' },
  { code: 'NEW_VALLEY', ar: 'الوادي الجديد', en: 'New Valley' },
  { code: 'KAFR_EL_SHEIKH', ar: 'كفر الشيخ', en: 'Kafr El Sheikh' },
  { code: 'DAMIETTA', ar: 'دمياط', en: 'Damietta' },
  { code: 'SOUTH_SINAI_RESORTS', ar: 'جنوب سيناء', en: 'South Sinai' },
] as const;

export type GovernorateCode = (typeof EGYPT_GOVERNORATES)[number]['code'];

/** Canonical permission keys enforced by the backend (RBAC). */
export const PERMISSIONS = {
  CLINIC_MANAGE: 'clinic:manage',
  BRANCH_MANAGE: 'branch:manage',
  USER_MANAGE: 'user:manage',
  ROLE_MANAGE: 'role:manage',
  DOCTOR_MANAGE: 'doctor:manage',
  DOCTOR_VIEW: 'doctor:view',
  PATIENT_CREATE: 'patient:create',
  PATIENT_VIEW: 'patient:view',
  PATIENT_UPDATE: 'patient:update',
  PATIENT_DELETE: 'patient:delete',
  MEDICAL_VIEW: 'medical:view',
  MEDICAL_WRITE: 'medical:write',
  APPOINTMENT_CREATE: 'appointment:create',
  APPOINTMENT_VIEW: 'appointment:view',
  APPOINTMENT_UPDATE: 'appointment:update',
  APPOINTMENT_CANCEL: 'appointment:cancel',
  PRESCRIPTION_CREATE: 'prescription:create',
  LAB_MANAGE: 'lab:manage',
  IMAGING_MANAGE: 'imaging:manage',
  SERVICE_MANAGE: 'service:manage',
  INVOICE_CREATE: 'invoice:create',
  INVOICE_VIEW: 'invoice:view',
  INVOICE_CANCEL: 'invoice:cancel',
  PAYMENT_CREATE: 'payment:create',
  REFUND_CREATE: 'refund:create',
  EXPENSE_MANAGE: 'expense:manage',
  CASHBOX_MANAGE: 'cashbox:manage',
  INSURANCE_MANAGE: 'insurance:manage',
  INVENTORY_MANAGE: 'inventory:manage',
  REPORT_VIEW: 'report:view',
  AUDIT_VIEW: 'audit:view',
  SUPPORT_MANAGE: 'support:manage',
  PLATFORM_ADMIN: 'platform:admin',
  SUBSCRIPTION_MANAGE: 'subscription:manage',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** System roles seeded on first boot. Custom roles can be added per clinic. */
export const SYSTEM_ROLES = [
  'super_admin',
  'platform_support',
  'clinic_owner',
  'clinic_manager',
  'branch_manager',
  'doctor',
  'assistant_doctor',
  'receptionist',
  'accountant',
  'nurse',
  'lab_technician',
  'pharmacist',
  'patient',
] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];

/** Default permission sets per system role (least privilege). */
export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, PermissionKey[]> = {
  super_admin: [
    PERMISSIONS.PLATFORM_ADMIN,
    PERMISSIONS.SUBSCRIPTION_MANAGE,
    PERMISSIONS.SUPPORT_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.REPORT_VIEW,
  ],
  platform_support: [PERMISSIONS.SUPPORT_MANAGE, PERMISSIONS.REPORT_VIEW],
  clinic_owner: [
    PERMISSIONS.CLINIC_MANAGE,
    PERMISSIONS.BRANCH_MANAGE,
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.ROLE_MANAGE,
    PERMISSIONS.DOCTOR_MANAGE,
    PERMISSIONS.DOCTOR_VIEW,
    PERMISSIONS.PATIENT_CREATE,
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.PATIENT_UPDATE,
    PERMISSIONS.PATIENT_DELETE,
    PERMISSIONS.MEDICAL_VIEW,
    PERMISSIONS.MEDICAL_WRITE,
    PERMISSIONS.APPOINTMENT_CREATE,
    PERMISSIONS.APPOINTMENT_VIEW,
    PERMISSIONS.APPOINTMENT_UPDATE,
    PERMISSIONS.APPOINTMENT_CANCEL,
    PERMISSIONS.PRESCRIPTION_CREATE,
    PERMISSIONS.LAB_MANAGE,
    PERMISSIONS.IMAGING_MANAGE,
    PERMISSIONS.SERVICE_MANAGE,
    PERMISSIONS.INVOICE_CREATE,
    PERMISSIONS.INVOICE_VIEW,
    PERMISSIONS.INVOICE_CANCEL,
    PERMISSIONS.PAYMENT_CREATE,
    PERMISSIONS.REFUND_CREATE,
    PERMISSIONS.EXPENSE_MANAGE,
    PERMISSIONS.CASHBOX_MANAGE,
    PERMISSIONS.INSURANCE_MANAGE,
    PERMISSIONS.INVENTORY_MANAGE,
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.AUDIT_VIEW,
  ],
  clinic_manager: [
    PERMISSIONS.BRANCH_MANAGE,
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.DOCTOR_MANAGE,
    PERMISSIONS.DOCTOR_VIEW,
    PERMISSIONS.PATIENT_CREATE,
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.PATIENT_UPDATE,
    PERMISSIONS.MEDICAL_VIEW,
    PERMISSIONS.APPOINTMENT_CREATE,
    PERMISSIONS.APPOINTMENT_VIEW,
    PERMISSIONS.APPOINTMENT_UPDATE,
    PERMISSIONS.APPOINTMENT_CANCEL,
    PERMISSIONS.SERVICE_MANAGE,
    PERMISSIONS.INVOICE_CREATE,
    PERMISSIONS.INVOICE_VIEW,
    PERMISSIONS.PAYMENT_CREATE,
    PERMISSIONS.EXPENSE_MANAGE,
    PERMISSIONS.CASHBOX_MANAGE,
    PERMISSIONS.INVENTORY_MANAGE,
    PERMISSIONS.REPORT_VIEW,
  ],
  branch_manager: [
    PERMISSIONS.DOCTOR_VIEW,
    PERMISSIONS.PATIENT_CREATE,
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.PATIENT_UPDATE,
    PERMISSIONS.APPOINTMENT_CREATE,
    PERMISSIONS.APPOINTMENT_VIEW,
    PERMISSIONS.APPOINTMENT_UPDATE,
    PERMISSIONS.APPOINTMENT_CANCEL,
    PERMISSIONS.INVOICE_CREATE,
    PERMISSIONS.INVOICE_VIEW,
    PERMISSIONS.PAYMENT_CREATE,
    PERMISSIONS.REPORT_VIEW,
  ],
  doctor: [
    PERMISSIONS.DOCTOR_VIEW,
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.MEDICAL_VIEW,
    PERMISSIONS.MEDICAL_WRITE,
    PERMISSIONS.APPOINTMENT_VIEW,
    PERMISSIONS.APPOINTMENT_UPDATE,
    PERMISSIONS.PRESCRIPTION_CREATE,
    PERMISSIONS.LAB_MANAGE,
    PERMISSIONS.IMAGING_MANAGE,
    PERMISSIONS.REPORT_VIEW,
  ],
  assistant_doctor: [
    PERMISSIONS.DOCTOR_VIEW,
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.MEDICAL_VIEW,
    PERMISSIONS.APPOINTMENT_VIEW,
    PERMISSIONS.APPOINTMENT_UPDATE,
  ],
  receptionist: [
    PERMISSIONS.PATIENT_CREATE,
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.PATIENT_UPDATE,
    PERMISSIONS.APPOINTMENT_CREATE,
    PERMISSIONS.APPOINTMENT_VIEW,
    PERMISSIONS.APPOINTMENT_UPDATE,
    PERMISSIONS.APPOINTMENT_CANCEL,
    PERMISSIONS.INVOICE_CREATE,
    PERMISSIONS.INVOICE_VIEW,
    PERMISSIONS.PAYMENT_CREATE,
  ],
  accountant: [
    PERMISSIONS.INVOICE_CREATE,
    PERMISSIONS.INVOICE_VIEW,
    PERMISSIONS.INVOICE_CANCEL,
    PERMISSIONS.PAYMENT_CREATE,
    PERMISSIONS.REFUND_CREATE,
    PERMISSIONS.EXPENSE_MANAGE,
    PERMISSIONS.CASHBOX_MANAGE,
    PERMISSIONS.INSURANCE_MANAGE,
    PERMISSIONS.REPORT_VIEW,
    PERMISSIONS.PATIENT_VIEW,
  ],
  nurse: [
    PERMISSIONS.PATIENT_VIEW,
    PERMISSIONS.MEDICAL_VIEW,
    PERMISSIONS.MEDICAL_WRITE,
    PERMISSIONS.APPOINTMENT_VIEW,
  ],
  lab_technician: [PERMISSIONS.LAB_MANAGE, PERMISSIONS.PATIENT_VIEW],
  pharmacist: [PERMISSIONS.PRESCRIPTION_CREATE, PERMISSIONS.PATIENT_VIEW, PERMISSIONS.INVENTORY_MANAGE],
  patient: [PERMISSIONS.PATIENT_VIEW, PERMISSIONS.APPOINTMENT_VIEW, PERMISSIONS.INVOICE_VIEW],
};

/** Format money in EGP with Egyptian locale (ar-EG). */
export function formatEGP(amount: number | string): string {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 2,
  }).format(n);
}

/** Format a date in Africa/Cairo timezone. */
export function formatCairoDate(date: Date | string, locale = 'ar-EG'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function isValidEgyptPhone(phone: string, opts: { allowLandline?: boolean } = {}): boolean {
  const normalized = phone.replace(/[\s-]/g, '');
  const re = opts.allowLandline ? EGYPT_CONTACT_PHONE_REGEX : EGYPT_PHONE_REGEX;
  return re.test(normalized);
}
