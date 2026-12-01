/**
 * ClinicPro seed script.
 *
 * Idempotent: safe to run repeatedly.
 *  - Seeds canonical permissions + system roles (global, clinicId = null).
 *  - Seeds SaaS plans (prices are data, editable from Super Admin).
 *  - Creates a super admin from env (SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD).
 *  - With SEED_DEMO=true, creates a clearly-labelled DEMO clinic (never in prod).
 */
import { PrismaClient, Prisma } from '@prisma/client';
import { hash } from 'bcryptjs';
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSIONS,
  SYSTEM_ROLES,
  type PermissionKey,
  type SystemRole,
} from '@clinicpro/shared';

const prisma = new PrismaClient();

const PERMISSION_LABELS: Record<string, { ar: string; en: string }> = {
  'clinic:manage': { ar: 'إدارة العيادة', en: 'Manage clinic' },
  'branch:manage': { ar: 'إدارة الفروع', en: 'Manage branches' },
  'user:manage': { ar: 'إدارة المستخدمين', en: 'Manage users' },
  'role:manage': { ar: 'إدارة الأدوار والصلاحيات', en: 'Manage roles' },
  'doctor:manage': { ar: 'إدارة الأطباء', en: 'Manage doctors' },
  'doctor:view': { ar: 'عرض الأطباء', en: 'View doctors' },
  'patient:create': { ar: 'إضافة مرضى', en: 'Create patients' },
  'patient:view': { ar: 'عرض المرضى', en: 'View patients' },
  'patient:update': { ar: 'تعديل المرضى', en: 'Update patients' },
  'patient:delete': { ar: 'حذف المرضى', en: 'Delete patients' },
  'medical:view': { ar: 'عرض السجلات الطبية', en: 'View medical records' },
  'medical:write': { ar: 'تعديل السجلات الطبية', en: 'Write medical records' },
  'appointment:create': { ar: 'حجز مواعيد', en: 'Create appointments' },
  'appointment:view': { ar: 'عرض المواعيد', en: 'View appointments' },
  'appointment:update': { ar: 'تعديل المواعيد', en: 'Update appointments' },
  'appointment:cancel': { ar: 'إلغاء المواعيد', en: 'Cancel appointments' },
  'prescription:create': { ar: 'كتابة الوصفات', en: 'Create prescriptions' },
  'lab:manage': { ar: 'إدارة التحاليل', en: 'Manage lab orders' },
  'imaging:manage': { ar: 'إدارة الأشعة', en: 'Manage imaging' },
  'service:manage': { ar: 'إدارة الخدمات والأسعار', en: 'Manage services' },
  'invoice:create': { ar: 'إنشاء فواتير', en: 'Create invoices' },
  'invoice:view': { ar: 'عرض الفواتير', en: 'View invoices' },
  'invoice:cancel': { ar: 'إلغاء الفواتير', en: 'Cancel invoices' },
  'payment:create': { ar: 'تسجيل المدفوعات', en: 'Record payments' },
  'refund:create': { ar: 'تنفيذ الاسترداد', en: 'Process refunds' },
  'expense:manage': { ar: 'إدارة المصروفات', en: 'Manage expenses' },
  'cashbox:manage': { ar: 'إدارة الخزينة', en: 'Manage cashboxes' },
  'insurance:manage': { ar: 'إدارة التأمين', en: 'Manage insurance' },
  'inventory:manage': { ar: 'إدارة المخزون', en: 'Manage inventory' },
  'report:view': { ar: 'عرض التقارير', en: 'View reports' },
  'audit:view': { ar: 'عرض سجل العمليات', en: 'View audit logs' },
  'support:manage': { ar: 'إدارة الدعم الفني', en: 'Manage support' },
  'platform:admin': { ar: 'إدارة المنصة', en: 'Platform administration' },
  'subscription:manage': { ar: 'إدارة الاشتراكات', en: 'Manage subscriptions' },
};

const ROLE_LABELS: Record<SystemRole, { ar: string; en: string }> = {
  super_admin: { ar: 'مدير المنصة', en: 'Super Admin' },
  platform_support: { ar: 'دعم المنصة', en: 'Platform Support' },
  clinic_owner: { ar: 'مالك العيادة', en: 'Clinic Owner' },
  clinic_manager: { ar: 'مدير العيادة', en: 'Clinic Manager' },
  branch_manager: { ar: 'مدير الفرع', en: 'Branch Manager' },
  doctor: { ar: 'طبيب', en: 'Doctor' },
  assistant_doctor: { ar: 'طبيب مساعد', en: 'Assistant Doctor' },
  receptionist: { ar: 'موظف استقبال', en: 'Receptionist' },
  accountant: { ar: 'محاسب', en: 'Accountant' },
  nurse: { ar: 'ممرض', en: 'Nurse' },
  lab_technician: { ar: 'فني معمل', en: 'Lab Technician' },
  pharmacist: { ar: 'صيدلي', en: 'Pharmacist' },
  patient: { ar: 'مريض', en: 'Patient' },
};

export async function seedPermissionsAndRoles(): Promise<void> {
  const permissionKeys = Object.values(PERMISSIONS) as PermissionKey[];

  for (const key of permissionKeys) {
    const label = PERMISSION_LABELS[key] ?? { ar: key, en: key };
    await prisma.permission.upsert({
      where: { key },
      create: { key, name: label.en, nameAr: label.ar },
      update: { name: label.en, nameAr: label.ar },
    });
  }
  console.log(`✔ permissions: ${permissionKeys.length}`);

  const permissions = await prisma.permission.findMany();
  const permissionIdByKey = new Map(permissions.map((p) => [p.key, p.id]));

  for (const roleName of SYSTEM_ROLES) {
    const label = ROLE_LABELS[roleName];
    const existingRole = await prisma.role.findFirst({ where: { name: roleName, clinicId: null } });
    const role = existingRole
      ? await prisma.role.update({
          where: { id: existingRole.id },
          data: { nameAr: label.ar, isSystem: true },
        })
      : await prisma.role.create({
          data: { name: roleName, nameAr: label.ar, clinicId: null, isSystem: true },
        });

    const keys = DEFAULT_ROLE_PERMISSIONS[roleName] ?? [];
    for (const key of keys) {
      const permissionId = permissionIdByKey.get(key);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        create: { roleId: role.id, permissionId },
        update: {},
      });
    }
  }
  console.log(`✔ system roles: ${SYSTEM_ROLES.length}`);
}

export async function seedPlans(): Promise<void> {
  const plans = [
    {
      name: 'basic',
      nameAr: 'الأساسية',
      description: 'للعيادات الفردية',
      monthlyPrice: 499,
      annualPrice: 4990,
      maxUsers: 5,
      maxBranches: 1,
      maxDoctors: 3,
      storageMb: 2048,
      sortOrder: 1,
    },
    {
      name: 'professional',
      nameAr: 'الاحترافية',
      description: 'للعيادات متعددة الأطباء',
      monthlyPrice: 999,
      annualPrice: 9990,
      maxUsers: 20,
      maxBranches: 3,
      maxDoctors: 15,
      storageMb: 10240,
      sortOrder: 2,
    },
    {
      name: 'enterprise',
      nameAr: 'المؤسسية',
      description: 'للمراكز والمجمعات الطبية',
      monthlyPrice: 1999,
      annualPrice: 19990,
      maxUsers: 100,
      maxBranches: 10,
      maxDoctors: 100,
      storageMb: 51200,
      sortOrder: 3,
    },
  ];

  for (const p of plans) {
    const existing = await prisma.plan.findFirst({ where: { name: p.name } });
    if (existing) {
      await prisma.plan.update({
        where: { id: existing.id },
        data: {
          nameAr: p.nameAr,
          description: p.description,
          monthlyPrice: new Prisma.Decimal(p.monthlyPrice),
          annualPrice: new Prisma.Decimal(p.annualPrice),
          maxUsers: p.maxUsers,
          maxBranches: p.maxBranches,
          maxDoctors: p.maxDoctors,
          storageMb: p.storageMb,
          sortOrder: p.sortOrder,
        },
      });
    } else {
      await prisma.plan.create({
        data: {
          name: p.name,
          nameAr: p.nameAr,
          description: p.description,
          monthlyPrice: new Prisma.Decimal(p.monthlyPrice),
          annualPrice: new Prisma.Decimal(p.annualPrice),
          maxUsers: p.maxUsers,
          maxBranches: p.maxBranches,
          maxDoctors: p.maxDoctors,
          storageMb: p.storageMb,
          sortOrder: p.sortOrder,
        },
      });
    }
  }
  console.log(`✔ plans: ${plans.length}`);
}

export async function seedSuperAdmin(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL ?? 'admin@clinicpro.app';
  const password = process.env.SUPER_ADMIN_PASSWORD ?? 'Admin@12345';

  const superAdminRole = await prisma.role.findFirst({ where: { name: 'super_admin', clinicId: null } });
  if (!superAdminRole) throw new Error('super_admin role missing — run seedPermissionsAndRoles first');

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      fullName: 'ClinicPro Super Admin',
      passwordHash: await hash(password, 12),
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
    update: {},
  });

  const existing = await prisma.userRole.findFirst({ where: { userId: user.id, roleId: superAdminRole.id } });
  if (!existing) {
    await prisma.userRole.create({ data: { userId: user.id, roleId: superAdminRole.id } });
  }
  console.log(`✔ super admin: ${email}`);
}

async function seedDemoClinic(): Promise<void> {
  if (process.env.SEED_DEMO !== 'true') {
    console.log('• demo data skipped (set SEED_DEMO=true to create clearly-labelled demo clinic)');
    return;
  }

  const ownerEmail = 'owner@demo.clinicpro.local';
  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    create: {
      email: ownerEmail,
      fullName: 'مالك عيادة تجريبية',
      passwordHash: await hash('Demo@12345', 12),
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
    update: {},
  });

  let clinic = await prisma.clinic.findFirst({ where: { members: { some: { userId: owner.id } } } });
  if (!clinic) {
    const plan = await prisma.plan.findFirst({ where: { name: 'professional' } });
    clinic = await prisma.clinic.create({
      data: {
        name: 'عيادة تجريبية — DEMO',
        slug: `demo-clinic-${Date.now()}`,
        email: ownerEmail,
        phone: '01000000000',
        status: 'ACTIVE',
        settings: { create: {} },
        subscription: {
          create: {
            planId: plan!.id,
            status: 'TRIAL',
            billingCycle: 'MONTHLY',
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        },
      },
    });
  }

  const branch = await prisma.branch.findFirst({ where: { clinicId: clinic.id } })
    ?? (await prisma.branch.create({
      data: {
        clinicId: clinic.id,
        name: 'الفرع الرئيسي — DEMO',
        address: 'القاهرة — بيانات تجريبية',
        phone: '0223456789',
        workingHours: { saturday: '09:00-17:00', sunday: '09:00-17:00' },
      },
    }));

  const ownerRole = await prisma.role.findFirst({ where: { name: 'clinic_owner', clinicId: null } });
  const member = await prisma.clinicMember.findFirst({ where: { clinicId: clinic.id, userId: owner.id } })
    ?? (await prisma.clinicMember.create({ data: { clinicId: clinic.id, userId: owner.id, status: 'ACTIVE' } }));
  if (ownerRole) {
    const hasRole = await prisma.userRole.findFirst({ where: { userId: owner.id, roleId: ownerRole.id, clinicMemberId: member.id } });
    if (!hasRole) await prisma.userRole.create({ data: { userId: owner.id, roleId: ownerRole.id, clinicMemberId: member.id } });
  }

  const existingService = await prisma.medicalService.findFirst({ where: { clinicId: clinic.id } });
  if (!existingService) {
    await prisma.medicalService.create({
      data: { clinicId: clinic.id, branchId: branch.id, name: 'Consultation — DEMO', nameAr: 'كشف — تجريبي', price: new Prisma.Decimal(300), durationMinutes: 20 },
    });
  }
  console.log('✔ demo clinic (marked DEMO) created: owner@demo.clinicpro.local / Demo@12345');
}

async function main(): Promise<void> {
  await seedPermissionsAndRoles();
  await seedPlans();
  await seedSuperAdmin();
  await seedDemoClinic();
  console.log('\nSeed completed.');
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
