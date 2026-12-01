# تهيئة بيئة التطوير — ClinicPro

## 1. الأدوات المطلوبة

| الأداة | الإصدار | ملاحظة |
| --- | --- | --- |
| Node.js | 20 LTS | `engines` في `package.json` |
| pnpm | 9.12.0 | `corepack enable && corepack prepare pnpm@9.12.0 --activate` |
| PostgreSQL | 16+ | محليًا أو Docker |
| Redis | 7+ | مطلوب للعامل والحد من المعدل |
| Docker (اختياري) | حديث | بديل عن التثبيت المحلي |
| Expo Go / محاكي | — | لتجربة تطبيقي الموبايل |

## 2. التثبيت

```bash
git clone <repo> clinicpro && cd clinicpro
cp .env.example .env
pnpm install
pnpm -r --filter './packages/*' build      # مهم: الـ API يستورد dist الخاص بالحزم
```

## 3. قاعدة البيانات والكاش

**بـ Docker (الأسرع):**
```bash
docker compose up -d postgres redis
```

**بدون Docker (Ubuntu/Debian):**
```bash
sudo apt install -y postgresql-16 redis-server
sudo -u postgres createuser -P clinicpro          # كلمة المرور: clinicpro_dev
sudo -u postgres createdb -O clinicpro clinicpro
sudo -u postgres createdb -O clinicpro clinicpro_test
sudo systemctl enable --now redis-server
```

قيم `.env` المطابقة:
```env
DATABASE_URL="postgresql://clinicpro:clinicpro_dev@localhost:5432/clinicpro?schema=public"
TEST_DATABASE_URL="postgresql://clinicpro:clinicpro_dev@localhost:5432/clinicpro_test?schema=public"
REDIS_URL="redis://localhost:6379"
```

> استخدم دائمًا `pnpm exec prisma` (الإصدار 5.22 المثبّت في المستودع). `npx prisma` قد يجلب إصدارًا
> أحدث ويكسر المخطط (P1012).

## 4. الترحيل والتهيئة

```bash
pnpm exec prisma migrate deploy --schema prisma/schema.prisma   # أو migrate dev أثناء التطوير
pnpm db:seed
```
الـ seed **idempotent** (يمكن تشغيله مرارًا): 34 صلاحية، 13 دورًا، 3 باقات، حساب Super Admin،
وعيادة تجريبية عند `SEED_DEMO=true`.

## 5. التشغيل

| العملية | الأمر | المنفذ |
| --- | --- | --- |
| API | `pnpm --filter @clinicpro/api start:dev` | 4000 (`/api/v1`, Swagger `/api/docs`) |
| Web | `pnpm --filter @clinicpro/web dev` | 3000 |
| Worker | `pnpm build:worker && pnpm --filter @clinicpro/worker start` | — |

تطبيقات الموبايل:
```bash
cd apps/doctor-mobile  && npx expo start
cd apps/patient-mobile && npx expo start
```
- عنوان الـ API يُقرأ من `app.json` → `expo.extra.apiUrl` (القيمة الافتراضية `http://localhost:4000/api/v1`).
- **على جهاز حقيقي** استبدلها بعنوان IP لجهازك على الشبكة (مثل `http://192.168.1.20:4000/api/v1`)،
  وأعد تشغيل Metro بعد التعديل.

## 6. المتغيرات — مرجع سريع

| المجموعة | المتغيرات |
| --- | --- |
| التطبيق | `NODE_ENV`, `APP_NAME`, `APP_PORT`, `APP_URL`, `WEB_URL`, `APP_TIMEZONE`, `APP_CURRENCY`, `APP_LOCALE` |
| البيانات | `DATABASE_URL`, `TEST_DATABASE_URL`, `REDIS_URL` |
| الأمان | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL_DAYS`, `BCRYPT_ROUNDS`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `RATE_LIMIT_*`, `CORS_ORIGINS` |
| البريد/الرسائل | `SMTP_*`, `EMAIL_PROVIDER`, `SMS_PROVIDER`, `SMS_API_KEY`, `WHATSAPP_PROVIDER`, `WHATSAPP_API_KEY` |
| الدفع | `PAYMENT_PROVIDER`, `PAYMENT_API_KEY`, `PAYMENT_WEBHOOK_SECRET` |
| العامل | `WORKER_CONCURRENCY`, `REMINDER_LEAD_HOURS`, `REMINDER_CHANNEL`, `APPOINTMENT_NO_SHOW_GRACE_MINUTES`, `TRIAL_ENDING_NOTICE_DAYS` |
| المراقبة | `LOG_LEVEL`, `SENTRY_DSN` |

- `*_PROVIDER=none` قيمة مشروعة: لا ادعاء إرسال، وتُسجَّل الإشعارات `FAILED` بسبب صريح.
- **لا تضع أي متغير فارغ** لقيمة متوقعة `enum` (يُعالج بـ`emptyAsUndefined`، لكن الأفضل حذف السطر).

## 7. المشكلات الشائعة

| العرض | السبب | الحل |
| --- | --- | --- |
| `P1012` عند prisma | إصدار Prisma جديد من `npx` | `pnpm exec prisma …` |
| `TS6059`/`rootDir` | حزم `packages/*` غير مبنية | `pnpm -r --filter './packages/*' build` |
| `PHONE_TAKEN` في الاختبارات | أرقام هواتف ثابتة | ولّد رقمًا فريدًا لكل تشغيل |
| `429` على `/portal/link` | حد 5/دقيقة | انتظر دقيقة أو ارفع `RATE_LIMIT_*` محليًا للاختبار |
| الموبايل لا يصل للـ API | `localhost` من جهاز حقيقي | استخدم IP الجهاز في `extra.apiUrl` |
| نوع `@types/react` لا يمكن تسميته (TS2742) | نسخ متعددة من الأنواع بين web والموبايل | `pnpm.overrides` تثبّت `@types/react` واحدة ثم `pnpm install` |
| خطأ `EADDRINUSE` | عملية قديمة على المنفذ | `pgrep -af "next-server|dist/main.js"` ثم اقتل بالـ PID |

## 8. أدوات مساعدة

```bash
pnpm db:generate     # prisma generate بعد تعديل المخطط
pnpm db:migrate      # prisma migrate dev
pnpm db:deploy       # prisma migrate deploy
pnpm db:seed
pnpm typecheck
pnpm test && pnpm test:worker && pnpm test:e2e
bash tests/e2e-smoke.sh
```
