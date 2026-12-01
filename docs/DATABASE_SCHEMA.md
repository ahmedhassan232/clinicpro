# مخطط قاعدة البيانات — ClinicPro

Prisma 5.22 · PostgreSQL 16 · **75 جدولًا** و**23 enum** · 3 ترحيلات:
`20261128195356_init` → `20261128200555_notification_delivery_metadata` → `20261128201319_patient_portal_account`.

المخطط الكامل: `prisma/schema.prisma` (مصدر الحقيقة). هذا المستند يشرح المجموعات وقرارات التصميم.

## 1. المستأجر والهوية

| الجدول | الدور | ملاحظات |
| --- | --- | --- |
| `User` | حساب بشري (موظف أو مريض أو مدير منصة) | كلمة المرور hash فقط، `deletedAt` للحذف المنطقي |
| `UserSession` | جلسات refresh | يُخزَّن `tokenHash` (SHA-256) لا التوكن نفسه، مع IP/UA |
| `PasswordResetToken` | إعادة تعيين كلمة المرور | توكن مُهشَّر + انتهاء صلاحية |
| `Clinic` | المستأجر | `slug`, `timezone` (Africa/Cairo), `currency` (EGP), `status` |
| `Branch` | فرع | `branchId` هو محور النطاق في RBAC |
| `ClinicMember` | عضوية المستخدم في العيادة | `@@unique([clinicId, userId])` |
| `BranchMember` | عضوية في فرع محدد | تُستخدم لحساب نطاق الفروع |
| `Role` / `Permission` / `RolePermission` / `UserRole` | RBAC | `Role.clinicId = null` تعني دورًا نظاميًا |
| `Invitation` | دعوات الموظفين | تنتهي صلاحيتها |
| `ClinicSetting`, `IntegrationSetting` | إعدادات العيادة (ضريبة، فوترة، تكاملات) | قيم قابلة للضبط، لا Hardcode |

`UserRole` يحمل `branchId` اختياريًا: وجوده يعني «هذا الدور داخل هذا الفرع فقط».

## 2. المرضى

`Patient` (MRN فريد داخل العيادة `@@unique([clinicId, mrn])`) + تفاصيل:
`PatientAddress`, `PatientContact`, `PatientAllergy`, `PatientCondition`, `PatientDocument`.

- `Patient.userId` (nullable) يربط حساب بوابة المريض بالسجل.
- كل حذف للمرضى منطقي (`deletedAt`) لأن السجلات الطبية لا تُمحى فعليًا.

## 3. الأطباء والجدولة

`Doctor` (مرتبط اختياريًا بـ`User` و`userId @unique`) · `DoctorSpecialty` · `DoctorBranch` ·
`DoctorSchedule` (dayOfWeek + start/end wall-clock في توقيت العيادة) · `DoctorLeave` ·
`DoctorCommission` (نسب العمولة).

## 4. المواعيد

`Appointment` (clinicId, branchId?, patientId, doctorId?, serviceId?, startsAt, endsAt, status) ·
`AppointmentService` · `AppointmentStatusHistory` (سجل انتقالات) · `WaitingList` · `AppointmentReminder`.

**منع التعارض:** قيد استبعاد على مستوى PostgreSQL للطبيب/الفترة الزمنية، بالإضافة إلى فحص منطقي داخل
المعاملة. أي انتهاك (`23P01`) يُترجم إلى `409 APPOINTMENT_CONFLICT`.

**الفهارس:** `(clinicId, startsAt)`, `(clinicId, doctorId, startsAt)`, `(clinicId, patientId)`, `(clinicId, status)`.

## 5. العمل الطبي

`Encounter` · `ClinicalNote` · `VitalSign` · `Diagnosis`/`EncounterDiagnosis` · `MedicalHistory` ·
`Prescription` + `PrescriptionItem` · `LabOrder`/`LabOrderItem`/`LabResult` · `ImagingOrder` ·
`MedicalProcedure` · `EncounterAttachment` · `MedicalService`.

## 6. المالية

| الجدول | ملاحظات |
| --- | --- |
| `Invoice` + `InvoiceItem` | `subtotal`, `discount`, `taxRate`, `taxAmount`, `total`, `paidAmount`, `balance` (Decimal 12,2) |
| `Payment` | `idempotencyKey @unique` لمنع تكرار الدفع، `method`, `status`, `paidAt` |
| `Refund` | لا يتجاوز إجمالي المدفوع (يُفرض في الخدمة داخل معاملة) |
| `Cashbox` + `CashTransaction` | رصيد الخزينة يُحدَّث ذرّيًا مع كل حركة |
| `Expense` | مصروفات تشغيلية |

كل المبالغ `Decimal(12,2)` (لا float) لتجنّب أخطاء التقريب، والعملة من `Clinic.currency`.

## 7. التأمين والمخزون

`InsuranceCompany` · `InsurancePlan` · `PatientInsurance` · `InsuranceClaim` ·
`InventoryItem` · `InventoryBatch` · `InventoryMovement` · `Supplier` · `PurchaseOrder`(+`PurchaseOrderItem`).

> الهيكل والصلاحيات موجودة؛ دورة عمل مطالبات التأمين وحركات المخزون الكاملة مدرجة في `ROADMAP.md`.

## 8. SaaS والمنصة

`Plan` + `PlanFeature` · `Subscription` (`clinicId @unique`) · `SubscriptionInvoice` ·
`PlatformPayment` (`idempotencyKey @unique`) · `Addon` + `SubscriptionAddon` · `SupportTicket` + `SupportMessage`.

**الأسعار والحدود** (`monthlyPrice`, `annualPrice`, `maxUsers`, `maxBranches`, `maxDoctors`, `storageMb`)
تُقرأ من `Plan` في قاعدة البيانات — لا قيمة ثابتة في الكود، وتُحرَّر من لوحة المنصة.

## 9. التشغيل والمراقبة

`Notification` (channel, status, attempts, `lastError`, `providerRef`, `data` JSON) · `AuditLog`
(actorId?, action, entityType, entityId, ipAddress, userAgent, metadata JSON).

- `Notification.lastError` يخزّن **رمز** سبب (مثل `NO_PROVIDER_CONFIGURED:SMS`) وليس نص رسالة أو بيانات مريض.
- `AuditLog.actorId = null` يعني إجراءً آليًا (worker)، ويُميَّز بـ`metadata.automated = true`.

## 10. قواعد عامة في المخطط

1. كل الجداول التشغيلية تحمل `clinicId` مع فهرس عليه، ما عدا جداول المنصة.
2. الحذف منطقي (`deletedAt`) في الكيانات المرجعية (مرضى/أطباء/فروع/خدمات).
3. `onDelete: Cascade` للكيانات التابعة، و`Restrict` حيث يمنع حذف مرجع مالي/طبي.
4. `createdAt`/`updatedAt` في كل الجداول القابلة للتعديل.
5. لا أعمدة تحتوي على كلمات مرور أو توكنات بصيغة قابلة للاستخدام.
