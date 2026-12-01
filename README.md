# ClinicPro — نظام إدارة العيادات والمراكز الطبية

Multi-tenant SaaS for Egyptian clinics and medical centres: web app for clinic staff, Super Admin console
for the platform operator, plus a doctor mobile app and a patient mobile app.

- **اللغة الافتراضية عربية (RTL)** مع تبديل كامل إلى الإنجليزية (LTR)
- **العملة: الجنيه المصري (EGP)** — **المنطقة الزمنية: Africa/Cairo** (مع مراعاة التوقيت الصيفي)
- **العزل بين العيادات (tenant isolation)** مفروض في طبقة الخدمة، وليس في الواجهة
- **RBAC بصلاحيات دقيقة ونطاق فروع** + سجل عمليات (audit) لكل إجراء حساس

> ⚠️ **قبل الإطلاق التجاري:** راجع متطلبات حماية البيانات والقطاع الصحي والفوترة المصرية مع مستشار قانوني
> متخصص (انظر `docs/SECURITY.md` و`docs/ROADMAP.md`). النظام لا يقدّم تشخيصًا آليًا ولا جرعات تلقائية.

---

## المحتويات

| المسار | الوصف |
| --- | --- |
| `apps/api` | NestJS REST API (`/api/v1`) + Swagger (`/api/docs`) |
| `apps/worker` | عامل الخلفية BullMQ (تذكيرات، عدم الحضور، دورة حياة الاشتراك، تسليم الإشعارات) |
| `apps/web` | Next.js 14 (App Router) — واجهة العيادة + الموقع التعريفي + لوحة المنصة |
| `apps/doctor-mobile` | تطبيق الطبيب (Expo / React Native + expo-router) |
| `apps/patient-mobile` | تطبيق المريض (Expo / React Native + expo-router) |
| `packages/shared` | الثوابت المشتركة: الصلاحيات، الأدوار، المحافظات، صيغ الهاتف المصري |
| `packages/types` | أنواع DTO المشتركة بين الواجهات والـ API |
| `packages/validation` | مخططات Zod للتحقق |
| `packages/config` | تحميل والتحقق من متغيرات البيئة |
| `prisma/` | مخطط قاعدة البيانات والترحيلات (3 ترحيلات) |
| `tests/` | سكربتات اختبار HTTP (smoke) |
|  | التوثيق الكامل (12 مستندًا) |

## البدء السريع (بيئة تطوير)

```bash
# 1) المتطلبات: Node 20+, pnpm 9.12+, PostgreSQL 16+, Redis 7+
pnpm install

# 2) البيئة
cp .env.example .env      # ثم عدّل القيم (DATABASE_URL, JWT secrets, ...)

# 3) قاعدة البيانات
pnpm -r --filter './packages/*' build
pnpm exec prisma migrate deploy --schema prisma/schema.prisma
pnpm db:seed              # 34 صلاحية، 13 دورًا، 3 باقات، حساب Super Admin

# 4) التشغيل
pnpm --filter @clinicpro/api start:dev        # API على :4000  (Swagger: /api/docs)
pnpm --filter @clinicpro/web dev              # الويب على :3000
pnpm --filter @clinicpro/worker start         # عامل الخلفية (بعد البناء: pnpm build:worker)
```

حسابات التهيئة (تُنشأ من متغيرات البيئة، وليست كلمات مرور ثابتة في الكود):

| الحساب | المصدر |
| --- | --- |
| Super Admin | `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` |
| عيادة تجريبية (اختياري) | `SEED_DEMO=true` → `owner@demo.clinicpro.local` |

## الاختبارات

```bash
pnpm --filter @clinicpro/api test        # اختبارات وحدة (timezone / DST)
pnpm --filter @clinicpro/api test:e2e    # 29 اختبار تكامل على قاعدة *_test
pnpm --filter @clinicpro/worker test     # 11 اختبارًا لمهام الخلفية
bash tests/e2e-smoke.sh                  # 24 تحققًا عبر HTTP على تشغيل حقيقي
```

نتائج آخر تشغيل موثّقة في `docs/TESTING.md`.

## المعمارية باختصار

```
Browser ──HTTPS──> apps/web (Next.js server components + server actions)
                        │  (HttpOnly cookie، لا يُخزَّن أي توكن في المتصفح)
                        ▼
                  apps/api (NestJS) ── Prisma ──> PostgreSQL (multi-tenant, RLS-like guards في الخدمة)
                        │
                        ├── Redis ← BullMQ ← apps/worker (تذكيرات/اشتراكات/إشعارات)
                        └── Swagger /api/docs
Doctor app / Patient app ──HTTPS──> apps/api (نفس واجهات REST، توكن في SecureStore)
```

التفاصيل: `docs/ARCHITECTURE.md`.

## النشر

- Docker: `docker compose up -d` (postgres + redis) و`docker compose --profile app up` (api + worker + web)
- CI: `.github/workflows/ci.yml` (typecheck + اختبارات + بناء للثلاث تطبيقات)
- خطوات النشر الكاملة: `docs/DEPLOYMENT.md`

> **Vercel:** التطبيق موصول بحسابك لكنه **متوقف (OFF)**. شغّله من إعدادات التكاملات قبل أن نستخدمه للنشر.

## وثائق المشروع

`docs/PROJECT_OVERVIEW.md` · `docs/REQUIREMENTS.md` · `docs/ARCHITECTURE.md` · `docs/DATABASE_SCHEMA.md` ·
`docs/API_DOCUMENTATION.md` · `docs/RBAC_MATRIX.md` · `docs/SECURITY.md` · `docs/DEPLOYMENT.md` ·
`docs/TESTING.md` · `docs/ENVIRONMENT_SETUP.md` · `docs/ROADMAP.md`

## الترخيص

مشروع خاص (proprietary). جميع الحقوق محفوظة.
