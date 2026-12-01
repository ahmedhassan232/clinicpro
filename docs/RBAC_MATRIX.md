# مصفوفة الصلاحيات والأدوار — ClinicPro

المصدر: `packages/shared/src/index.ts` (تُهيَّأ في قاعدة البيانات عبر `apps/api/prisma/seed.ts`).
**34 صلاحية** · **13 دورًا نظاميًا**. يمكن لمالك العيادة إنشاء أدوار مخصصة وتحرير صلاحياتها.

## 1. الصلاحيات (34)

| المجموعة | الصلاحيات |
| --- | --- |
| العيادة والإدارة | `clinic:manage` · `branch:manage` · `user:manage` · `role:manage` |
| الأطباء | `doctor:manage` · `doctor:view` |
| المرضى | `patient:create` · `patient:view` · `patient:update` · `patient:delete` |
| الطب | `medical:view` · `medical:write` |
| المواعيد | `appointment:create` · `appointment:view` · `appointment:update` · `appointment:cancel` |
| الوصفات | `prescription:create` |
| التشخيص | `lab:manage` · `imaging:manage` · `service:manage` |
| المالية | `invoice:create` · `invoice:view` · `invoice:cancel` · `payment:create` · `refund:create` · `expense:manage` · `cashbox:manage` · `insurance:manage` |
| المخزون | `inventory:manage` |
| الرقابة | `report:view` · `audit:view` |
| المنصة | `support:manage` · `platform:admin` · `subscription:manage` |

## 2. مصفوفة الأدوار

| الصلاحية | mowner | mgr | bmgr | doctor | asst | recep | acct | nurse | lab | pharm | patient | super | support |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| clinic:manage | ✅ | | | | | | | | | | | | |
| branch:manage | ✅ | ✅ | | | | | | | | | | | |
| user:manage | ✅ | ✅ | | | | | | | | | | | |
| role:manage | ✅ | | | | | | | | | | | | |
| doctor:manage | ✅ | ✅ | | | | | | | | | | | |
| doctor:view | ✅ | ✅ | ✅ | ✅ | ✅ | | | | | | | | |
| patient:create | ✅ | ✅ | ✅ | | | ✅ | | | | | | | |
| patient:view | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | | |
| patient:update | ✅ | ✅ | ✅ | | | ✅ | | | | | | | |
| patient:delete | ✅ | | | | | | | | | | | | |
| medical:view | ✅ | ✅ | | ✅ | ✅ | | | ✅ | | | | | |
| medical:write | ✅ | | | ✅ | | | | ✅ | | | | | |
| appointment:create | ✅ | ✅ | ✅ | | | ✅ | | | | | | | |
| appointment:view | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | | ✅ | | | ✅ | | |
| appointment:update | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | | | | | | | |
| appointment:cancel | ✅ | ✅ | ✅ | | | ✅ | | | | | | | |
| prescription:create | ✅ | | | ✅ | | | | | | ✅ | | | |
| lab:manage | ✅ | | | ✅ | | | | | ✅ | | | | |
| imaging:manage | ✅ | | | ✅ | | | | | | | | | |
| service:manage | ✅ | ✅ | | | | | | | | | | | |
| invoice:create | ✅ | ✅ | ✅ | | | ✅ | ✅ | | | | | | |
| invoice:view | ✅ | ✅ | ✅ | | | ✅ | ✅ | | | | ✅ | | |
| invoice:cancel | ✅ | | | | | | ✅ | | | | | | |
| payment:create | ✅ | ✅ | ✅ | | | ✅ | ✅ | | | | | | |
| refund:create | ✅ | | | | | | ✅ | | | | | | |
| expense:manage | ✅ | ✅ | | | | | ✅ | | | | | | |
| cashbox:manage | ✅ | ✅ | | | | | ✅ | | | | | | |
| insurance:manage | ✅ | | | | | | ✅ | | | | | | |
| inventory:manage | ✅ | ✅ | | | | | | | | ✅ | | | |
| report:view | ✅ | ✅ | ✅ | ✅ | | | ✅ | | | | | | ✅ |
| audit:view | ✅ | | | | | | | | | | | ✅ | |
| support:manage | | | | | | | | | | | | ✅ | ✅ |
| platform:admin | | | | | | | | | | | | ✅ | |
| subscription:manage | | | | | | | | | | | | ✅ | |

mowner = clinic_owner · mgr = clinic_manager · bmgr = branch_manager · doctor = doctor · asst = assistant_doctor ·
recep = receptionist · acct = accountant · nurse = nurse · lab = lab_technician · pharm = pharmacist ·
patient = patient · super = super_admin · support = platform_support

## 3. نطاق الفروع

الصلاحية تحدد «ماذا»، ونطاق الفروع يحدد «أين»:

1. إذا كان `UserRole.branchId` محددًا → المستخدم يعمل داخل هذا الفرع فقط.
2. إن لم يكن محددًا ويوجد `BranchMember` → النطاق هو تلك الفروع.
3. مالك العيادة / `branch:manage` → كل فروع العيادة.
4. أي طلب على `branchId` خارج النطاق → `403 BRANCH_FORBIDDEN`.

## 4. ضوابط إضافية

- `platform:admin` يُفحص في الخادم لكل مسار `/admin/*` بغض النظر عن واجهة المستخدم.
- حذف مريض (`patient:delete`) حذف منطقي ويُسجّل في `audit_logs` مع السبب.
- مريض البوابة يحصل على `patient` role لكنه **لا يستخدم** واجهات الموظفين: مسارات `/portal/*`
  تتجاهل أي `patientId` مرسل، وتستخدم `Patient.userId` من التوكن فقط (403 `PORTAL_NOT_LINKED` إن لم يوجد ربط).
- الطبيب في تطبيق الموبايل يرى مواعيده افتراضيًا (`doctorId = me.doctor.id`) لكنه يستطيع طلب كل مواعيد
  عيادته بحسب صلاحية `appointment:view`.
