# دليل النشر — ClinicPro

## 1. المتطلبات

- Node.js 20 LTS · pnpm 9.12
- PostgreSQL 16 (أو مُدار: RDS/Neon/Supabase)
- Redis 7 (BullMQ)
- نطاق + شهادة TLS، وتخزين كائنات (S3/MinIO) إن استخدمت المرفقات

## 2. النشر بـ Docker Compose (أبسط مسار)

```bash
cp .env.example .env      # ثم املأ كل القيم — لا تستخدم قيم الأمثلة
docker compose up -d postgres redis
docker compose run --rm api pnpm exec prisma migrate deploy --schema prisma/schema.prisma
docker compose --profile app up -d --build      # api + worker + web
docker compose ps
curl -fsS http://localhost:4000/api/v1/health
```

- الصور: `apps/api/Dockerfile` (multi-stage، مستخدم غير جذري ضمن node:20-alpine)،
  `apps/worker/Dockerfile`، `apps/web/Dockerfile`. كلها تبني حزم `packages/*` أولًا.
- صحة الـ API تُفحص على `/api/v1/health` (البادئة العامة للـ API)، وhealthcheck الويب على `/`.
- العامل لا يفتح منفذًا؛ مراقبته عبر اللوجات وحالة الـ queues.

## 3. النشر اليدوي (VPS)

```bash
# 1) الكود والحزم
git clone <repo> && cd clinicpro
pnpm install --frozen-lockfile
pnpm -r --filter './packages/*' build

# 2) قاعدة البيانات
pnpm exec prisma generate --schema prisma/schema.prisma
pnpm db:deploy            # = prisma migrate deploy
pnpm db:seed             # أول مرة فقط

# 3) البناء
pnpm build:api && pnpm build:worker && pnpm build:web

# 4) التشغيل (pm2 / systemd)
pm2 start apps/api/dist/main.js --name clinicpro-api
pm2 start apps/worker/dist/main.js --name clinicpro-worker
pm2 start "pnpm --filter @clinicpro/web start" --name clinicpro-web
```

ضع nginx أمام الاثنين (TLS، ضغط، حدود طلب، ورؤوس أمان):

```nginx
server {
  server_name app.example.com;
  location /api/ { proxy_pass http://127.0.0.1:4000; proxy_set_header Host $host; }
  location /     { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; }
}
```

## 4. متغيرات البيئة الحرجة

| المتغير | لماذا |
| --- | --- |
| `DATABASE_URL` | اتصال PostgreSQL (مع `?schema=public`) |
| `REDIS_URL` | BullMQ والحد من المعدل |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | أسرار قوية ≥ 32 حرفًا، مختلفة تمامًا |
| `ACCESS_TOKEN_TTL` / `REFRESH_TOKEN_TTL` | عمر التوكنات |
| `CORS_ORIGINS` | أصل الويب فقط (وليس `*`) |
| `APP_URL` | روابط البريد (إعادة تعيين كلمة المرور) |
| `WORKER_CONCURRENCY` · `REMINDER_LEAD_HOURS` · `REMINDER_CHANNEL` | سلوك العامل |
| `APPOINTMENT_NO_SHOW_GRACE_MINUTES` · `TRIAL_ENDING_NOTICE_DAYS` | عتبات الأعمال |
| `EMAIL_PROVIDER` / `SMS_PROVIDER` / `WHATSAPP_PROVIDER` | `none` تعني: لا ادعاء إرسال |
| `STORAGE_*` | S3/MinIO للمرفقات |

## 5. CI/CD

`.github/workflows/ci.yml` يعمل على كل push/PR إلى `main`:

1. `pnpm install --frozen-lockfile`
2. بناء `packages/*` + `prisma generate` + `migrate deploy` على قاعدة اختبار
3. تهيئة (seed)
4. typecheck لـ api/worker/web
5. اختبارات وحدة (api + worker)
6. اختبارات e2e للـ API
7. بناء api + worker + web

الخدمات (postgres/redis) تُشغَّل كـ service containers؛ لا حاجة لأسرار إنتاج في CI.

## 6. النسخ الاحتياطي والاستعادة

```bash
# نسخة
pg_dump "$DATABASE_URL" -Fc -f backup_$(date +%F).dump
# استعادة (على قاعدة فارغة)
pg_restore -d "$TARGET_DATABASE_URL" --no-owner --clean backup_YYYY-MM-DD.dump
```

- نسخة يومية آلية + احتفاظ 30 يومًا، ومحاولة استعادة مُختبَرة شهريًا.
- Redis ليس مصدر حقيقة (المهام تُعاد جدولتها)، لكن فقدانه يعني تأخّر تذكيرات حتى الدورة التالية.

## 7. المراقبة

- `/api/v1/health` (قاعدة + Redis).
- تنبيهات: معدل 5xx، زمن استجابة p95، عمق الـ queues، فشل الإرسال المتكرر.
- راجع `audit_logs` للأنشطة الحساسة، و`notifications.lastError` لمشاكل التسليم.

## 8. الترقية

```bash
git pull && pnpm install --frozen-lockfile
pnpm -r --filter './packages/*' build
pnpm db:deploy
pnpm build:api && pnpm build:worker && pnpm build:web
pm2 reload clinicpro-api clinicpro-worker clinicpro-web
```

- الترحيلات في هذا المشروع إضافية (إضافة، لا حذف) — لكن راجع كل ترحيل قبل الإنتاج.
- استخدم نشرًا تدريجيًا واحدًا في كل مرة لأن العامل والـ API يتشاركان المخطط.

## 9. Vercel (تطبيق الويب)

**الحالة: التكامل موصول بحسابك لكنه متوقف (OFF).** لن يُنفَّذ أي نشر قبل تفعيله من إعدادات التطبيقات.

### ما الذي يصلح على Vercel وما لا يصلح

| المكوّن | Vercel؟ | السبب |
| --- | --- | --- |
| `apps/web` (Next.js) | ✅ | Server Components/Actions تعمل على Serverless |
| `apps/api` (NestJS) | ❌ | يحتاج Redis + اتصالات طويلة وسلوك throttler مستمر |
| `apps/worker` (BullMQ) | ❌ | عملية دائمة تقرأ من Redis بلا نهاية |

لذلك الـ API والعامل يحتاجان استضافة دائمة (VPS / Railway / Render / Fly.io)، والويب يمكن أن يبقى على Vercel.
**بدون API عام مُنشور، الويب على Vercel يعرض الموقع التعريفي فقط، وأي دخول/لوحة يفشل** — لا تُعلن للناس
أنه «شغّال» قبل نشر الـ API.

### الإعداد الجاهز في المستودع

`vercel.json` في الجذر + **Root Directory = `apps/web`** في إعدادات مشروع Vercel:

```json
{
  "framework": "nextjs",
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "next build",
  "outputDirectory": ".next",
  "regions": ["fra1"]
}
```

- `apps/web` لا يستورد شيئًا من `packages/*` (أُزيلت الاعتماديات غير المستخدمة)، فالبناء لا يحتاج خطوة بناء الحزم.
- رؤوس أمان (nosniff / DENY / Referrer-Policy / Permissions-Policy) مُعرَّفة في `vercel.json`.
- المنطقة `fra1` (فرانكفورت) أقرب مركز لـ Vercel من مصر.

### متغيرات البيئة على Vercel

| المتغير | القيمة | ملاحظة |
| --- | --- | --- |
| `API_INTERNAL_URL` | `https://<api-host>/api/v1` | يستخدمه الخادم للنداءات (Server Actions/RSC) |
| `NEXT_PUBLIC_API_URL` | نفس القيمة | للاستخدام في المتصفح إن لزم |
| `NODE_ENV` | `production` | افتراضي على Vercel |

> الكوكيز: `COOKIE_SECURE=true` في الإنتاج، وإلا لن تُثبَّت كوكي الجلسة على HTTPS.

### خطوات النشر

```bash
# بعد تفعيل تكامل Vercel في المحادثة
vercel link                       # اختيار المشروع
vercel env add API_INTERNAL_URL   # قيمة API العام
vercel --prod
```

### تذكير أمني

الـ API يجب أن يسمح بأصل الويب: `CORS_ORIGINS=https://<your-app>.vercel.app` (وليس `*`)،
و`APP_URL`/`WEB_URL` على النطاق الحقيقي حتى تعمل روابط إعادة تعيين كلمة المرور.
