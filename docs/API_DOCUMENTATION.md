# توثيق الـ API — ClinicPro v1

- **Base URL:** `http://localhost:4000/api/v1`
- **Swagger UI:** `http://localhost:4000/api/docs` (مولّد تلقائيًا من الكود)
- **المصادقة:** `Authorization: Bearer <accessToken>`
- **نطاق العيادة:** `X-Clinic-Id: <clinicId>` (إلزامي لواجهات الموظفين؛ يُتحقق منه مقابل عضويات المستخدم)
- **الغلاف:** كل الاستجابات `{ "success": true, "data": ... }` أو `{ "success": false, "error": { code, message, details? } }`
- **الفهرسة:** `?page=1&pageSize=20` مع `meta: { page, pageSize, total, totalPages }`

## رموز الأخطاء الشائعة

| HTTP | code | المعنى |
| --- | --- | --- |
| 400 | `BAD_REQUEST`, `INVALID_DATE`, `INVALID_TRANSITION` | مدخلات غير صحيحة |
| 401 | `UNAUTHORIZED` | توكن مفقود/منتهٍ |
| 403 | `FORBIDDEN_PERMISSION`, `BRANCH_FORBIDDEN`, `PORTAL_NOT_LINKED`, `PORTAL_CLINIC_FORBIDDEN` | صلاحية/نطاق |
| 404 | `*_NOT_FOUND` | غير موجود أو خارج نطاق المستأجر |
| 409 | `APPOINTMENT_CONFLICT`, `PAYMENT_DUPLICATED`, `PATIENT_ALREADY_LINKED` | تعارض |
| 429 | `ThrottlerException` | تجاوز حد المحاولات |

---

## Auth

| Method | Path | الوصف |
| --- | --- | --- |
| POST | `/auth/register` | تسجيل مالك جديد؛ يعيد `accessToken` + `refreshToken` |
| POST | `/auth/login` | تسجيل الدخول |
| POST | `/auth/logout` | إبطال الجلسة |
| POST | `/auth/refresh` | توكن وصول جديد من refresh |
| POST | `/auth/forgot-password` | إرسال رمز إعادة التعيين (يُسجَّل الإرسال عبر العامل) |
| POST | `/auth/reset-password` | تعيين كلمة مرور جديدة برمز صالح |
| GET | `/auth/me` | بيانات المستخدم + `tenant` (clinicId, branchIds, roles, permissions, isPlatformAdmin) + `doctor` |

## العيادة والفروع والصلاحيات

| Method | Path | الوصف |
| --- | --- | --- |
| GET/POST | `/clinics` | قائمة/إنشاء عيادة (الإنشاء ينشئ فرعًا افتراضيًا واشتراكًا تجريبيًا) |
| GET/PATCH/DELETE | `/clinics/:id` | قراءة/تعديل/تعطيل |
| GET/POST | `/branches` · GET/PATCH/DELETE `/branches/:id` | إدارة الفروع |
| GET | `/roles/permissions` | قائمة الصلاحيات المتاحة لتحرير الدور |
| GET/POST | `/roles` | الأدوار |
| PATCH | `/roles/:id/permissions` | تعديل صلاحيات دور |
| POST | `/roles/assign` | إسناد دور لمستخدم (مع نطاق فرع اختياري) |
| GET/POST | `/users` · GET/PATCH `/users/:id` | الموظفون (حد الباقة `maxUsers` مطبَّق) |

## الأطباء

| Method | Path | الوصف |
| --- | --- | --- |
| GET/POST | `/doctors` · GET/PATCH `/doctors/:id` | الأطباء |
| GET/POST | `/doctors/specialties` | التخصصات |
| GET/POST | `/doctors/:id/schedule` | دوام الطبيب (wall-clock بتوقيت العيادة) |
| POST | `/doctors/:id/leaves` | إجازة |

## المرضى

| Method | Path | الوصف |
| --- | --- | --- |
| GET | `/patients?search=&page=` | بحث بالاسم/الهاتف/MRN (يشمل السجلات غير المرتبطة بفرع) |
| POST | `/patients` | تسجيل مريض (MRN تلقائي) |
| GET/PATCH/DELETE | `/patients/:id` | قراءة (مُدقَّقة)/تعديل/حذف منطقي |
| GET | `/patients/:id/medical-records` | السجل الطبي الكامل (مُدقَّق) |

## المواعيد

| Method | Path | الوصف |
| --- | --- | --- |
| GET | `/appointments?from=&to=&status=&doctorId=&patientId=` | القائمة |
| POST | `/appointments` | حجز — يعيد `409` عند التعارض |
| GET/PATCH | `/appointments/:id` | تفاصيل/تعديل |
| POST | `/appointments/:id/check-in` · `/complete` · `/cancel` · `/status` | انتقالات الحالة |
| GET | `/appointments/availability?doctorId=&date=YYYY-MM-DD` | المواعيد المتاحة (Africa/Cairo، DST-aware) |
| GET/POST | `/appointments/waiting-list` | قائمة الانتظار |

## الزيارات والوصفات والتحاليل والخدمات

| Method | Path | الوصف |
| --- | --- | --- |
| POST/GET | `/encounters` · GET/PATCH `/encounters/:id` | الزيارات |
| POST | `/encounters/:id/complete` · `/diagnoses` · `/vitals` · `/notes` | مكونات الزيارة |
| POST/GET | `/prescriptions` · GET `/prescriptions/:id` | الوصفات (يكتبها الطبيب) |
| POST/GET | `/lab-orders` · PATCH `/lab-orders/:id` · POST `/lab-results` | التحاليل |
| POST/GET | `/imaging-orders` · PATCH `/imaging-orders/:id` | الأشعة |
| GET/POST/PATCH/DELETE | `/services` | الخدمات الطبية وأسعارها |

## المالية

| Method | Path | الوصف |
| --- | --- | --- |
| GET/POST | `/invoices` · GET `/invoices/:id` | الفواتير |
| GET | `/invoices/statement/:patientId` | كشف حساب |
| POST | `/invoices/:id/cancel` | إلغاء (لا يُسمح بعد وجود مدفوعات) |
| GET/POST | `/payments` | المدفوعات (يدعم `idempotencyKey`) |
| GET/POST | `/refunds` | المرتجعات |
| GET/POST | `/expenses` · `/cashboxes` · GET `/cashboxes/:id/transactions` | المصروفات والخزائن |

## التقارير والتدقيق والإشعارات

| Method | Path | الوصف |
| --- | --- | --- |
| GET | `/reports/dashboard` · `/revenue` · `/appointments` · `/doctors` · `/branches` | التقارير |
| GET | `/audit-logs` | سجل العمليات (مع ترشيح) |
| GET | `/notifications` · PATCH `/notifications/:id/read` · POST `/notifications/read-all` | الإشعارات |

## SaaS (عام + Super Admin)

| Method | Path | الوصول |
| --- | --- | --- |
| GET | `/plans` | عام (الأسعار من قاعدة البيانات) |
| GET | `/subscriptions/me` | موظفو العيادة |
| GET | `/admin/analytics` | `platform:admin` |
| GET | `/admin/clinics?search=` | `platform:admin` |
| GET/POST | `/admin/subscriptions` · PATCH `/admin/subscriptions/:id` | `subscription:manage` |
| GET/POST | `/admin/payments` | `subscription:manage` (idempotency مدعوم) |
| POST | `/admin/plans` · PATCH `/admin/plans/:id` | `platform:admin` |

## بوابة المريض (`/portal`)

كل هذه الواجهات تنسخ هوية المريض من التوكن — لا يقبل الخادم `patientId` من العميل.

| Method | Path | الوصف |
| --- | --- | --- |
| POST | `/portal/link` | ربط الحساب بـ MRN + الهاتف المسجل (محدود المعدل: 5/دقيقة) |
| GET | `/portal/me` | ملفات المريض المرتبطة بالحساب |
| GET | `/portal/appointments?scope=upcoming\|past` | مواعيده |
| POST | `/portal/appointments` | حجز (قواعد التعارض نفسها) |
| POST | `/portal/appointments/:id/cancel` | إلغاء |
| GET | `/portal/prescriptions` | وصفاته (قراءة مُدقَّقة) |
| GET | `/portal/invoices` | فواتيره |
| GET | `/portal/doctors?clinicId=` | أطباء عيادته |
| GET | `/portal/availability?doctorId=&date=` | المواعيد المتاحة |

## Health

`GET /health` → `{ status, database, redis }` (يستخدمه Docker وCI).

---

## أمثلة

```bash
# تسجيل مالك عيادة
curl -X POST http://localhost:4000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"مالك العيادة","email":"owner@example.test","password":"Str0ngPass!23","phone":"01012345678"}'

# إنشاء عيادة (بالـ token)
curl -X POST http://localhost:4000/api/v1/clinics \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"عيادة النور","governorate":"BENI_SUEF"}'

# حجز موعد (يرفض التعارض بـ409)
curl -X POST http://localhost:4000/api/v1/appointments \
  -H "Authorization: Bearer $TOKEN" -H "X-Clinic-Id: $CLINIC" -H 'Content-Type: application/json' \
  -d '{"patientId":"...","doctorId":"...","startsAt":"2026-12-01T09:00:00.000Z","endsAt":"2026-12-01T09:15:00.000Z"}'

# بوابة المريض: ربط ثم حجز
curl -X POST http://localhost:4000/api/v1/portal/link \
  -H "Authorization: Bearer $PATIENT_TOKEN" -H 'Content-Type: application/json' \
  -d '{"mrn":"MRN-000001","phone":"01012345678"}'
```
