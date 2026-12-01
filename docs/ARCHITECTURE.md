# المعمارية — ClinicPro

## 1. نظرة عامة

```
┌──────────────────────────── الواجهات ────────────────────────────┐
│ apps/web (Next.js 14, RSC)   apps/doctor-mobile   apps/patient-mobile │
│  Server Components + Actions  Expo + expo-router   Expo + expo-router │
└───────────────┬────────────────────────┬────────────────────────┘
                │ HTTPS (cookie HttpOnly)│ HTTPS (Bearer في SecureStore)
                ▼                        ▼
        ┌───────────────────────────────────────┐
        │  apps/api — NestJS 10, /api/v1        │
        │  Guards: Jwt → Tenant → Permissions   │
        │  Modules: auth, clinics, branches,    │
        │  roles, users, doctors, patients,     │
        │  appointments, encounters,            │
        │  prescriptions, lab, services,        │
        │  finance, reports, subscriptions,     │
        │  admin, notifications, portal, audit  │
        └───────┬───────────────────┬───────────┘
                │ Prisma            │ enqueue (BullMQ)
                ▼                   ▼
        ┌──────────────┐    ┌──────────────┐   ┌────────────────────┐
        │ PostgreSQL16 │    │    Redis 7   │◄──┤ apps/worker        │
        │ 76 جدولًا    │    │ queues       │   │ notifications      │
        └──────────────┘    └──────────────┘   │ appointments       │
                                               │ subscriptions      │
                                               │ maintenance (cron) │
                                               └────────────────────┘
```

## 2. مبادئ التصميم

1. **الخادم هو مصدر الحقيقة للأمان.** الواجهة تُخفي ما لا يملك المستخدم صلاحيته (UX)، لكن كل قرار
   أمني (مصادقة، صلاحية، نطاق فرع، عزل مستأجر) يُتخذ داخل الـ API.
2. **لا توكنات في المتصفح.** الويب يحفظ التوكن في كوكي HttpOnly ويُنفّذ كل قراءات البيانات في
   Server Components/Actions، فلا يصل أي توكن أو بيانات طبية إلى JavaScript العميل.
3. **المعاملات المالية ذرّية.** كل تغيير مالي داخل `prisma.$transaction` مع تحديث رصيد الخزينة والفواتير،
   ومفتاح idempotency يمنع تسجيل الدفعة مرتين.
4. **القرارات الطبية للإنسان.** النظام يخزّن ويُنظّم فقط؛ لا منطق يقترح تشخيصًا أو جرعة.
5. **لا Hardcode في القواعد التجارية.** الأسعار/الحدود/نسب الضريبة/عتبات التذكير في قاعدة البيانات أو البيئة.
6. **قابلة للتشغيل بلا Docker محليًا** (PostgreSQL + Redis مباشرة) **وبـ Docker** في النشر.

## 3. طبقات الـ API

| الطبقة | الملف | المسؤولية |
| --- | --- | --- |
| HTTP | `*.controller.ts` | التوجيه، DTO، Swagger، `@Permissions` |
| الحراسة | `common/guards/*` | `JwtAuthGuard` ← `TenantGuard` (بناء `TenantContext`) ← `PermissionsGuard` |
| الخدمة | `*.service.ts` | قواعد العمل + عزل المستأجر + تدقيق |
| البيانات | `PrismaService` | استعلامات مع `clinicId` إلزامي دائمًا في طبقة الخدمة |
| التدقيق | `AuditService` | كتابة `audit_logs` في نفس مسار الطلب |
| الإشعارات | `NotificationsService` | إنشاء الإشعار + إرساله للـ queue |

`TenantContext` = `{ userId, clinicId, branchIds, roles, permissions, isPlatformAdmin }`.

- `requireClinic()` يرفض الطلب إذا لم يكن للمستخدم عيادة نشطة.
- `assertBranch()` يمنع الوصول لفرع خارج نطاق المستخدم.
- `assertClinic()` يمنع أي محاولة لبيانات عيادة أخرى، و`X-Clinic-Id` المتحايل عليه يُرفض.

## 4. تدفق الحجز (مع منع التعارض)

```
POST /appointments
  └─ TenantGuard: clinicId من X-Clinic-Id (مُتحقَّق منه مقابل عضويات المستخدم)
  └─ PermissionsGuard: appointment:create
  └─ AppointmentsService.create()
       └─ $transaction
            ├─ assertNoConflict(doctor, startsAt, endsAt)   ← فحص تداخل زمني
            ├─ INSERT appointment (PENDING)
            └─ INSERT status_history
       └─ catch 23P01 (EXCLUDE constraint) → 409 APPOINTMENT_CONFLICT
       └─ AuditService.log('appointment.create')
```

قيد قاعدة البيانات هو الضمانة النهائية ضد السباق (race) بين طلبين متزامنين.

## 5. عامل الخلفية

| Queue | المهمة | الجدولة |
| --- | --- | --- |
| `notifications` | تسليم إشعار (EMAIL/SMS/WHATSAPP) عبر Transport مُهيّأ | فوري |
| `appointments` | إنشاء تذكير الموعد + إشعاره | يُجدَّل من maintenance |
| `maintenance` | `appointment-reminders` / `appointment-no-show` / `subscription-lifecycle` | cron: 5/15/دقيقة كل ساعة |
| `subscriptions` | تشغيل دورة حياة الاشتراك يدويًا/مجمّعًا | عند الطلب |

**قواعد صارمة:**
- إن لم يكن هناك مزوّد رسائل مُهيّأ (`SMS_PROVIDER=none`) فالرسالة تُعلَّم `FAILED` بسبب صريح
  `NO_PROVIDER_CONFIGURED` — لا يُدّعى الإرسال أبدًا.
- `jobId` مشتق من المعرّف لمنع التكرار (BullMQ يمنع النقطتين `:` في المعرّف).
- كل تغيير تلقائي (NO_SHOW، انتهاء اشتراك) يُسجَّل في `audit_logs` بـ `automated: true`.
- القيم (عتبة التذكير، فترة السماح، مدة التجربة) من متغيرات البيئة.

## 6. الويب (Next.js)

- `app/(public)` — موقع تعريفي (الأسعار تُقرأ من `GET /plans`، لا قيم ثابتة).
- `app/(auth)` — دخول/تسجيل.
- `app/(app)` — تطبيق العيادة، محمي في `layout.tsx` عبر `GET /auth/me`، والقائمة الجانبية تُفلتر بالصلاحيات.
- `app/(admin)` — لوحة المنصة، محمية بصلاحية `platform:admin` في الخادم (والـ API يعيد التحقق).
- `app/actions/*` — Server Actions تنادي الـ API وتحوّل أخطاءه إلى رسائل عربية.
- `lib/api.ts` — عميل API من جهة الخادم فقط (`server-only`).

## 7. تطبيقات الموبايل

- `expo-router` مع مجموعات مسارات: `(tabs)` للشاشات الرئيسية، وشاشات تفاصيل منفصلة.
- التوكن في `expo-secure-store` (وليس AsyncStorage).
- الطبيب: يحمل ترويسة `X-Clinic-Id` (عيادة نشطة محفوظة بأمان) لأن واجهات الموظفين تتطلبها.
- المريض: لا يستخدم واجهات الموظفين إطلاقًا، بل `/portal/*` التي تنسخ هوية المريض من التوكن.
- كل شاشات الواجهة تعرض نصوصًا عربية/إنجليزية من `src/lib/i18n.ts`.

## 8. قرارات معمارية مسجّلة (ADR مختصرة)

| # | القرار | السبب |
| --- | --- | --- |
| ADR-1 | عزل المستأجر عبر `clinicId` في كل استعلام خدمة (لا RLS في النسخة الحالية) | بساطة + قابلية الاختبار؛ RLS مُرشَّحة في `ROADMAP` |
| ADR-2 | JWT قصير العمر + Refresh مخزّن كـ hash في `user_sessions` | إبطال الجلسات فوري |
| ADR-3 | Bcrypt (12 round) وتدوير التوكنات | مقاومة التخمين |
| ADR-4 | ثوابت الصلاحيات في `packages/shared` وتهيئتها في قاعدة البيانات | مصدر واحد للأدوار والصلاحيات |
| ADR-5 | ربط حساب المريض بـ MRN + هاتف مسجّل (بدل كلمة سر للعيادة) | لا حساب طبي مسبق؛ وOTP مضاف في `ROADMAP` |
| ADR-6 | BullMQ + Redis | تذكيرات/مهام دورية موثوقة مع إعادة محاولة |
| ADR-7 | Prisma 5.22 + ترحيلات صريحة | توليد أنواع دقيقة وإمكانية مراجعة تغييرات المخطط |
