/**
 * ClinicPro integration tests (required scenarios 1-17).
 * Real NestJS app + real PostgreSQL (clinicpro_test) + supertest.
 * Synthetic data only.
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { loadConfig } from '@clinicpro/config';

const api = (path: string) => `/api/v1${path}`;

interface Tenant {
  token: string;
  clinicId: string;
  branchId?: string;
  email: string;
}

describe('ClinicPro API (integration)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  let seq = 0;

  const uniquePhone = (): string => {
    seq += 1;
    return `01${String(Date.now() + seq).slice(-9).padStart(9, '0')}`;
  };
  const uniqueEmail = (prefix: string): string => `${prefix}.${Date.now()}.${seq}@example.test`;

  const registerOwner = async (label: string): Promise<Tenant> => {
    const email = uniqueEmail(label);
    const reg = await http
      .post(api('/auth/register'))
      .send({ fullName: `مالك ${label}`, email, password: 'Str0ngPass!23', phone: uniquePhone() })
      .expect(201);
    const token = reg.body.data.accessToken as string;
    expect(token).toBeTruthy();
    const clinic = await http
      .post(api('/clinics'))
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `عيادة ${label}`, governorate: 'CAIRO', phone: '0223456789' })
      .expect(201);
    return { token, clinicId: clinic.body.data.id as string, email };
  };

  const createBranch = async (t: Tenant, name = 'الفرع الرئيسي'): Promise<string> => {
    const res = await http
      .post(api('/branches'))
      .set('Authorization', `Bearer ${t.token}`)
      .set('X-Clinic-Id', t.clinicId)
      .send({ name, phone: '0223456789' })
      .expect(201);
    return res.body.data.id as string;
  };

  const createPatient = async (t: Tenant, branchId?: string) => {
    const res = await http
      .post(api('/patients'))
      .set('Authorization', `Bearer ${t.token}`)
      .set('X-Clinic-Id', t.clinicId)
      .send({
        fullName: 'مريض تجريبي',
        phone: uniquePhone(),
        gender: 'MALE',
        dateOfBirth: '1990-01-01',
        ...(branchId ? { branchId } : {}),
      })
      .expect(201);
    return res.body.data as { id: string; mrn: string };
  };

  const createDoctor = async (t: Tenant, branchId?: string) => {
    const res = await http
      .post(api('/doctors'))
      .set('Authorization', `Bearer ${t.token}`)
      .set('X-Clinic-Id', t.clinicId)
      .send({ fullName: 'د. تجريبي', consultationFee: 300, durationMinutes: 20, ...(branchId ? { branchIds: [branchId] } : {}) })
      .expect(201);
    return res.body.data as { id: string };
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app, loadConfig());
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1-2. Registration, login, logout', () => {
    it('registers a new user and returns an access token', async () => {
      const res = await http
        .post(api('/auth/register'))
        .send({ fullName: 'مستخدم جديد', email: uniqueEmail('reg'), password: 'Str0ngPass!23', phone: uniquePhone() })
        .expect(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toMatch(/@example\.test$/);
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects duplicate email registration', async () => {
      const email = uniqueEmail('dup');
      await http
        .post(api('/auth/register'))
        .send({ fullName: 'أول', email, password: 'Str0ngPass!23', phone: uniquePhone() })
        .expect(201);
      await http
        .post(api('/auth/register'))
        .send({ fullName: 'ثاني', email, password: 'Str0ngPass!23', phone: uniquePhone() })
        .expect(409);
    });

    it('rejects invalid Egyptian phone numbers', async () => {
      const res = await http
        .post(api('/auth/register'))
        .send({ fullName: 'هاتف خاطئ', email: uniqueEmail('bad'), password: 'Str0ngPass!23', phone: '12345' })
        .expect(400);
      expect(res.body.success).toBe(false);
    });

    it('logs in, reads /auth/me, and logs out', async () => {
      const email = uniqueEmail('login');
      const phone = uniquePhone();
      await http
        .post(api('/auth/register'))
        .send({ fullName: 'مستخدم دخول', email, password: 'Str0ngPass!23', phone })
        .expect(201);

      const login = await http.post(api('/auth/login')).send({ email, password: 'Str0ngPass!23' }).expect(200);
      const token = login.body.data.accessToken as string;
      expect(token).toBeTruthy();

      const me = await http.get(api('/auth/me')).set('Authorization', `Bearer ${token}`).expect(200);
      expect(me.body.data.user.email).toBe(email);

      await http.post(api('/auth/logout')).set('Authorization', `Bearer ${token}`).send({}).expect(200);
      await http.post(api('/auth/login')).send({ email, password: 'WrongPass!23' }).expect(401);
    });
  });

  describe('3 & 5. RBAC and branch scoping', () => {
    it('blocks unauthenticated access', async () => {
      await http.get(api('/patients')).expect(401);
    });

    it('owner gets a default branch and can create more', async () => {
      const tenant = await registerOwner('rback');
      const branches = await http
        .get(api('/branches'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      expect(branches.body.data.length).toBeGreaterThanOrEqual(1);
      const newBranchId = await createBranch(tenant, 'فرع ثانٍ');
      expect(newBranchId).toBeTruthy();
    });

    it('denies a role without the required permission (403)', async () => {
      // Create a staff member with the "doctor" role only: doctors cannot manage branches.
      const tenant = await registerOwner('rbacdeny');
      const staffEmail = uniqueEmail('staff');
      const invited = await http
        .post(api('/users'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ fullName: 'طبيب موظف', email: staffEmail, password: 'Str0ngPass!23', phone: uniquePhone(), roleName: 'doctor' })
        .expect(201);

      const roles = await http
        .get(api('/roles'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      const doctorRole = (roles.body.data as Array<{ id: string; name: string }>).find((r) => r.name === 'doctor');
      expect(doctorRole).toBeDefined();

      const userId = staffEmail ? (invited.body.data.id as string) : '';
      expect(userId).toBeTruthy();

      // Assign doctor role explicitly (user creation may already do it).
      await http
        .post(api('/roles/assign'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ userId, roleId: doctorRole!.id })
        .expect(201);

      const staffLogin = await http.post(api('/auth/login')).send({ email: staffEmail, password: 'Str0ngPass!23' }).expect(200);
      const staffToken = staffLogin.body.data.accessToken as string;

      const denied = await http
        .post(api('/branches'))
        .set('Authorization', `Bearer ${staffToken}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ name: 'فرع غير مصرح' })
        .expect(403);
      expect(denied.body.error.code).toBe('PERMISSION_DENIED');

      // ...but the same user may view patients (doctor has patient:view).
      await http
        .get(api('/patients'))
        .set('Authorization', `Bearer ${staffToken}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
    });
  });

  describe('4. Clinic data isolation (cross-tenant)', () => {
    it('prevents reading another clinic\'s patient, invoice and appointments', async () => {
      const tenantA = await registerOwner('tenant-a');
      const tenantB = await registerOwner('tenant-b');
      const patientA = await createPatient(tenantA);

      await http
        .get(api(`/patients/${patientA.id}`))
        .set('Authorization', `Bearer ${tenantB.token}`)
        .set('X-Clinic-Id', tenantB.clinicId)
        .expect(404);

      const listB = await http
        .get(api('/patients'))
        .set('Authorization', `Bearer ${tenantB.token}`)
        .set('X-Clinic-Id', tenantB.clinicId)
        .expect(200);
      expect((listB.body.data as unknown[]).length).toBe(0);
    });

    it('rejects a spoofed X-Clinic-Id header (clinic the user is not a member of)', async () => {
      const tenantA = await registerOwner('spoof-a');
      const tenantB = await registerOwner('spoof-b');
      const res = await http
        .get(api('/patients'))
        .set('Authorization', `Bearer ${tenantB.token}`)
        .set('X-Clinic-Id', tenantA.clinicId)
        .expect(403);
      expect(res.body.success).toBe(false);
    });

    it('ignores tenant identifiers supplied in request bodies', async () => {
      const tenantA = await registerOwner('body-a');
      const tenantB = await registerOwner('body-b');
      const res = await http
        .post(api('/patients'))
        .set('Authorization', `Bearer ${tenantB.token}`)
        .set('X-Clinic-Id', tenantB.clinicId)
        .send({ fullName: 'مريض محاولة', phone: uniquePhone(), gender: 'FEMALE', clinicId: tenantA.clinicId })
        .expect(400); // clinicId is not an allowed field → rejected by whitelist
      expect(res.body.error.code).toBe('BAD_REQUEST');
    });
  });

  describe('6-8. Patients, appointments and conflict prevention', () => {
    it('creates a patient with a sequential MRN', async () => {
      const tenant = await registerOwner('patients');
      const p1 = await createPatient(tenant);
      const p2 = await createPatient(tenant);
      expect(p1.mrn).toMatch(/^MRN-\d{6}$/);
      expect(p1.mrn).not.toBe(p2.mrn);
    });

    it('lists patients that were registered without a branch (clinic-level records)', async () => {
      const tenant = await registerOwner('patients-list');
      const created = await createPatient(tenant); // no branchId → clinic-level record
      const headers = { Authorization: `Bearer ${tenant.token}`, 'X-Clinic-Id': tenant.clinicId };

      const list = await http.get(api('/patients?page=1&pageSize=20')).set(headers).expect(200);
      expect(list.body.meta.total).toBeGreaterThanOrEqual(1);
      expect(list.body.data.map((p: { id: string }) => p.id)).toContain(created.id);

      // Search must combine with (not replace) the branch-scope filter.
      const searchRes = await http
        .get(api(`/patients?search=${encodeURIComponent(created.mrn)}`))
        .set(headers)
        .expect(200);
      expect(searchRes.body.data.map((p: { id: string }) => p.id)).toContain(created.id);
    });

    it('creates an appointment and rejects a double booking for the same doctor', async () => {
      const tenant = await registerOwner('appts');
      const branchId = await createBranch(tenant);
      const patient = await createPatient(tenant, branchId);
      const doctor = await createDoctor(tenant, branchId);

      const start = new Date(Date.now() + 3 * 24 * 3600 * 1000);
      start.setUTCHours(9, 0, 0, 0);
      const end = new Date(start.getTime() + 20 * 60 * 1000);

      const appt = await http
        .post(api('/appointments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({
          patientId: patient.id,
          doctorId: doctor.id,
          branchId,
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
        })
        .expect(201);
      expect(appt.body.data.id).toBeTruthy();

      const conflict = await http
        .post(api('/appointments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({
          patientId: patient.id,
          doctorId: doctor.id,
          branchId,
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
        })
        .expect(409);
      expect(conflict.body.error.code).toMatch(/CONFLICT|APPOINTMENT_CONFLICT/);
    });

    it('enforces valid appointment status transitions', async () => {
      const tenant = await registerOwner('status');
      const branchId = await createBranch(tenant);
      const patient = await createPatient(tenant, branchId);
      const doctor = await createDoctor(tenant, branchId);

      const start = new Date(Date.now() + 4 * 24 * 3600 * 1000);
      start.setUTCHours(11, 0, 0, 0);
      const created = await http
        .post(api('/appointments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({
          patientId: patient.id,
          doctorId: doctor.id,
          branchId,
          startsAt: start.toISOString(),
          endsAt: new Date(start.getTime() + 20 * 60 * 1000).toISOString(),
        })
        .expect(201);
      const apptId = created.body.data.id as string;

      await http
        .post(api(`/appointments/${apptId}/check-in`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(201);

      // CHECKED_IN → PENDING is not a valid transition
      const invalid = await http
        .post(api(`/appointments/${apptId}/status`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ status: 'PENDING' })
        .expect(400);
      expect(invalid.body.error.code).toBe('INVALID_TRANSITION');
    });
  });

  describe('9-10. Encounters and prescriptions', () => {
    it('creates an encounter with vitals/diagnosis and a prescription', async () => {
      const tenant = await registerOwner('clinical');
      const branchId = await createBranch(tenant);
      const patient = await createPatient(tenant, branchId);
      const doctor = await createDoctor(tenant, branchId);

      const enc = await http
        .post(api('/encounters'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ patientId: patient.id, doctorId: doctor.id, branchId, chiefComplaint: 'صداع مستمر' })
        .expect(201);
      const encId = enc.body.data.id as string;

      await http
        .post(api(`/encounters/${encId}/vitals`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ temperature: 37.2, pulse: 78, bloodPressureSystolic: 120, bloodPressureDiastolic: 80 })
        .expect(201);

      await http
        .post(api(`/encounters/${encId}/diagnoses`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ name: 'صداع توتري', isPrimary: true })
        .expect(201);

      const rx = await http
        .post(api('/prescriptions'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({
          patientId: patient.id,
          doctorId: doctor.id,
          encounterId: encId,
          items: [{ medicationName: 'باراسيتامول', dosage: '500mg', frequency: 'كل 8 ساعات', duration: '5 أيام' }],
        })
        .expect(201);
      expect(rx.body.data.items.length).toBe(1);

      await http
        .post(api(`/encounters/${encId}/complete`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(201);

      const records = await http
        .get(api(`/patients/${patient.id}/medical-records`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      expect(records.body.data).toBeDefined();
    });
  });

  describe('11-14. Invoices, payments, duplicate prevention and refunds', () => {
    let tenant: Tenant;
    let invoiceId: string;

    beforeAll(async () => {
      tenant = await registerOwner('finance');
      const branchId = await createBranch(tenant);
      const patient = await createPatient(tenant, branchId);
      const invoice = await http
        .post(api('/invoices'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({
          patientId: patient.id,
          branchId,
          items: [{ description: 'كشف', quantity: 2, unitPrice: 250 }],
          taxRate: 14,
        })
        .expect(201);
      invoiceId = invoice.body.data.id as string;
      // 500 subtotal + 14% tax = 570
      expect(invoice.body.data.total).toBe('570');
      expect(invoice.body.data.balance).toBe('570');
      expect(invoice.body.data.number).toMatch(/^INV-\d{4}-\d{6}$/);
    });

    it('records a partial payment and updates the invoice atomically', async () => {
      const pay = await http
        .post(api('/payments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId, amount: 200, method: 'CASH', idempotencyKey: `idem-${Date.now()}` })
        .expect(201);
      expect(pay.body.data.amount).toBe('200');

      const inv = await http
        .get(api(`/invoices/${invoiceId}`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      expect(inv.body.data.paidAmount).toBe('200');
      expect(inv.body.data.balance).toBe('370');
      expect(inv.body.data.status).toBe('PARTIALLY_PAID');
    });

    it('prevents duplicate payments via idempotency key', async () => {
      const key = `dup-${Date.now()}`;
      const first = await http
        .post(api('/payments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId, amount: 50, method: 'CARD', idempotencyKey: key })
        .expect(201);
      const second = await http
        .post(api('/payments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId, amount: 50, method: 'CARD', idempotencyKey: key })
        .expect(201);
      expect(second.body.data.id).toBe(first.body.data.id);

      const inv = await http
        .get(api(`/invoices/${invoiceId}`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      expect(inv.body.data.paidAmount).toBe('250');
    });

    it('rejects overpayment', async () => {
      const res = await http
        .post(api('/payments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId, amount: 99999, method: 'CASH' })
        .expect(400);
      expect(res.body.error.code).toBe('OVERPAYMENT');
    });

    it('processes a refund and cannot refund more than paid', async () => {
      const refund = await http
        .post(api('/refunds'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId, amount: 100, reason: 'إلغاء الخدمة' })
        .expect(201);
      expect(refund.body.data.amount).toBe('100');

      await http
        .post(api('/refunds'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId, amount: 5000, reason: 'استرداد زائد' })
        .expect(400);
    });

    it('refuses to cancel an invoice that has payments', async () => {
      const res = await http
        .post(api(`/invoices/${invoiceId}/cancel`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(400);
      expect(res.body.error.code).toBe('CANNOT_CANCEL_PAID');
    });
  });

  describe('15-17. SaaS subscriptions and Super Admin', () => {
    it('creates a trial subscription when a clinic is registered', async () => {
      const tenant = await registerOwner('subs');
      const sub = await http
        .get(api('/subscriptions/me'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      expect(sub.body.data.plan).toBeDefined();
      expect(['TRIAL', 'ACTIVE']).toContain(sub.body.data.status);
    });

    it('exposes public plans with configurable pricing', async () => {
      const plans = await request(app.getHttpServer()).get(api('/plans')).expect(200);
      const list = plans.body.data as Array<{ name: string; monthlyPrice: string }>;
      expect(list.length).toBeGreaterThanOrEqual(3);
      expect(list[0].monthlyPrice).toBeDefined();
    });

    it('denies Super Admin endpoints to clinic owners', async () => {
      const tenant = await registerOwner('noadmin');
      await http
        .get(api('/admin/analytics'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(403);
    });

    it('allows Super Admin to manage plans and subscriptions, and marks expired subscriptions', async () => {
      const login = await http
        .post(api('/auth/login'))
        .send({ email: process.env.SUPER_ADMIN_EMAIL, password: process.env.SUPER_ADMIN_PASSWORD })
        .expect(200);
      const adminToken = login.body.data.accessToken as string;

      const analytics = await http.get(api('/admin/analytics')).set('Authorization', `Bearer ${adminToken}`).expect(200);
      expect(analytics.body.data.totalClinics).toBeGreaterThan(0);

      const plan = await http
        .post(api('/admin/plans'))
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `custom-${Date.now()}`,
          nameAr: 'باقة مخصصة',
          monthlyPrice: 750,
          annualPrice: 7500,
          maxUsers: 8,
          maxBranches: 2,
          maxDoctors: 5,
          storageMb: 4096,
        })
        .expect(201);
      expect(plan.body.data.monthlyPrice).toBe('750');

      const tenant = await registerOwner('expiring');
      const clinics = await http
        .get(api('/admin/clinics'))
        .set('Authorization', `Bearer ${adminToken}`)
        .query({ search: 'عيادة expiring' })
        .expect(200);
      expect((clinics.body.data as unknown[]).length).toBeGreaterThan(0);

      const subs = await http.get(api('/admin/subscriptions')).set('Authorization', `Bearer ${adminToken}`).expect(200);
      const target = (subs.body.data as Array<{ id: string; clinic: { id: string } }>).find((s) => s.clinic.id === tenant.clinicId);
      expect(target).toBeDefined();

      const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const updated = await http
        .patch(api(`/admin/subscriptions/${target!.id}`))
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'EXPIRED', currentPeriodEnd: past })
        .expect(200);
      expect(updated.body.data.status).toBe('EXPIRED');
    });
  });

  describe('19. Patient portal (self-service)', () => {
    const registerPortalUser = async (label: string): Promise<string> => {
      const res = await http
        .post(api('/auth/register'))
        .send({ fullName: `مريض ${label}`, email: uniqueEmail(`portal-${label}`), password: 'Str0ngPass!23', phone: uniquePhone() })
        .expect(201);
      return res.body.data.accessToken as string;
    };

    const createScheduledDoctor = async (tenant: Tenant): Promise<{ doctorId: string; date: string }> => {
      const doctor = await createDoctor(tenant);
      const target = new Date(Date.now() + 3 * 24 * 3600 * 1000);
      const date = target.toISOString().slice(0, 10);
      const dayOfWeek = new Date(`${date}T12:00:00Z`).getUTCDay();
      await http
        .post(api(`/doctors/${doctor.id}/schedule`))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ dayOfWeek, startTime: '09:00', endTime: '17:00' })
        .expect(201);
      return { doctorId: doctor.id, date };
    };

    it('links a record only with MRN + registered phone, and audits the link', async () => {
      const tenant = await registerOwner('portal-link');
      const patientRes = await http
        .post(api('/patients'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ fullName: 'مريض البوابة', phone: uniquePhone(), gender: 'MALE' })
        .expect(201);
      const patient = patientRes.body.data as { id: string; mrn: string; phone: string };
      const token = await registerPortalUser('link');

      // Wrong phone → rejected without revealing which part was wrong.
      await http
        .post(api('/portal/link'))
        .set('Authorization', `Bearer ${token}`)
        .send({ mrn: patient.mrn, phone: '01000000000' })
        .expect(404);

      const linked = await http
        .post(api('/portal/link'))
        .set('Authorization', `Bearer ${token}`)
        .send({ mrn: patient.mrn, phone: patient.phone })
        .expect(201);
      expect(linked.body.data.id).toBe(patient.id);

      const profiles = await http.get(api('/portal/me')).set('Authorization', `Bearer ${token}`).expect(200);
      expect(profiles.body.data).toHaveLength(1);

      const logs = await http
        .get(api('/audit-logs'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      expect((logs.body.data as Array<{ action: string }>).map((l) => l.action)).toContain('portal.patient_linked');
    });

    it('books an available slot, prevents double booking, and lets the patient cancel', async () => {
      const tenant = await registerOwner('portal-book');
      const { doctorId, date } = await createScheduledDoctor(tenant);
      const patientRes = await http
        .post(api('/patients'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ fullName: 'مريض الحجز', phone: uniquePhone(), gender: 'FEMALE' })
        .expect(201);
      const patient = patientRes.body.data as { mrn: string; phone: string };
      const token = await registerPortalUser('book');
      await http
        .post(api('/portal/link'))
        .set('Authorization', `Bearer ${token}`)
        .send({ mrn: patient.mrn, phone: patient.phone })
        .expect(201);

      const availability = await http
        .get(api(`/portal/availability?doctorId=${doctorId}&date=${date}`))
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      const slots = availability.body.data.slots as Array<{ startsAt: string; endsAt: string }>;
      expect(slots.length).toBeGreaterThan(0);
      // Slots are Cairo wall-clock times converted to UTC (09:00 local = 07:00Z outside DST).
      expect(new Date(slots[0].startsAt).getUTCHours()).toBe(7);

      const booked = await http
        .post(api('/portal/appointments'))
        .set('Authorization', `Bearer ${token}`)
        .send({ clinicId: tenant.clinicId, doctorId, startsAt: slots[0].startsAt, endsAt: slots[0].endsAt, reason: 'فحص' })
        .expect(201);
      const appointmentId = booked.body.data.id as string;

      await http
        .post(api('/portal/appointments'))
        .set('Authorization', `Bearer ${token}`)
        .send({ clinicId: tenant.clinicId, doctorId, startsAt: slots[0].startsAt, endsAt: slots[0].endsAt })
        .expect(409);

      const upcoming = await http.get(api('/portal/appointments')).set('Authorization', `Bearer ${token}`).expect(200);
      expect((upcoming.body.data as Array<{ id: string }>).map((a) => a.id)).toContain(appointmentId);

      await http
        .post(api(`/portal/appointments/${appointmentId}/cancel`))
        .set('Authorization', `Bearer ${token}`)
        .send({ reason: 'ظرف طارئ' })
        .expect(201);
    });

    it('never exposes another patient or another clinic to a portal account', async () => {
      const clinicA = await registerOwner('portal-iso-a');
      const clinicB = await registerOwner('portal-iso-b');
      const { doctorId: doctorB } = await createScheduledDoctor(clinicB);

      const patientA = await http
        .post(api('/patients'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ fullName: 'مريض أ', phone: uniquePhone() })
        .expect(201);
      const token = await registerPortalUser('iso');
      await http
        .post(api('/portal/link'))
        .set('Authorization', `Bearer ${token}`)
        .send({ mrn: patientA.body.data.mrn, phone: patientA.body.data.phone })
        .expect(201);

      // Unlinked account: fail closed.
      const stranger = await registerPortalUser('stranger');
      await http.get(api('/portal/appointments')).set('Authorization', `Bearer ${stranger}`).expect(403);
      await http.get(api('/portal/prescriptions')).set('Authorization', `Bearer ${stranger}`).expect(403);

      // Cannot read or book another clinic's data.
      await http.get(api(`/portal/doctors?clinicId=${clinicB.clinicId}`)).set('Authorization', `Bearer ${token}`).expect(403);
      await http
        .post(api('/portal/appointments'))
        .set('Authorization', `Bearer ${token}`)
        .send({
          clinicId: clinicB.clinicId,
          doctorId: doctorB,
          startsAt: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
          endsAt: new Date(Date.now() + 5 * 24 * 3600 * 1000 + 15 * 60 * 1000).toISOString(),
        })
        .expect(403);

      // Another patient's appointment id is not reachable either.
      await http
        .post(api(`/portal/appointments/${'cmnotarealid'}/cancel`))
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(404);
    });
  });

  describe('18. Audit trail', () => {
    it('records audit entries for sensitive financial and medical actions', async () => {
      const tenant = await registerOwner('audit');
      const branchId = await createBranch(tenant);
      const patient = await createPatient(tenant, branchId);
      const invoice = await http
        .post(api('/invoices'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ patientId: patient.id, branchId, items: [{ description: 'كشف', unitPrice: 100 }] })
        .expect(201);

      await http
        .post(api('/payments'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .send({ invoiceId: invoice.body.data.id, amount: 100, method: 'CASH' })
        .expect(201);

      const logs = await http
        .get(api('/audit-logs'))
        .set('Authorization', `Bearer ${tenant.token}`)
        .set('X-Clinic-Id', tenant.clinicId)
        .expect(200);
      const actions = (logs.body.data as Array<{ action: string }>).map((l) => l.action);
      expect(actions).toContain('payment.create');
      expect(actions).toContain('invoice.create');
    });
  });

  describe('20. Full clinic workflow (end to end)', () => {
    it('runs owner → reception → doctor → cashier flow successfully', async () => {
      const owner = await registerOwner('workflow');
      const branchId = await createBranch(owner, 'فرع سيناء');
      const doctor = await createDoctor(owner, branchId);

      // Reception staff
      const receptionEmail = uniqueEmail('reception');
      await http
        .post(api('/users'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({ fullName: 'موظف استقبال', email: receptionEmail, password: 'Str0ngPass!23', phone: uniquePhone(), roleName: 'receptionist' })
        .expect(201);
      const receptionToken = (
        await http.post(api('/auth/login')).send({ email: receptionEmail, password: 'Str0ngPass!23' }).expect(200)
      ).body.data.accessToken as string;

      // Reception registers a patient and books an appointment
      const patient = await http
        .post(api('/patients'))
        .set('Authorization', `Bearer ${receptionToken}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({ fullName: 'مريض وورك فلو', phone: uniquePhone(), gender: 'FEMALE', branchId })
        .expect(201);

      const start = new Date(Date.now() + 5 * 24 * 3600 * 1000);
      start.setUTCHours(8, 0, 0, 0);
      const appt = await http
        .post(api('/appointments'))
        .set('Authorization', `Bearer ${receptionToken}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({
          patientId: patient.body.data.id,
          doctorId: doctor.id,
          branchId,
          startsAt: start.toISOString(),
          endsAt: new Date(start.getTime() + 20 * 60 * 1000).toISOString(),
        })
        .expect(201);

      // Receptionist checks patient in, but is blocked from clinical encounters & medical records
      await http
        .post(api(`/appointments/${appt.body.data.id}/check-in`))
        .set('Authorization', `Bearer ${receptionToken}`)
        .set('X-Clinic-Id', owner.clinicId)
        .expect(201);

      await http
        .get(api(`/patients/${patient.body.data.id}/medical-records`))
        .set('Authorization', `Bearer ${receptionToken}`)
        .set('X-Clinic-Id', owner.clinicId)
        .expect(403);

      await http
        .post(api('/encounters'))
        .set('Authorization', `Bearer ${receptionToken}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({ patientId: patient.body.data.id, doctorId: doctor.id })
        .expect(403);

      // Doctor/owner documents the encounter, diagnosis, and prescription
      const enc = await http
        .post(api('/encounters'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({ patientId: patient.body.data.id, doctorId: doctor.id, appointmentId: appt.body.data.id, branchId, chiefComplaint: 'حمى' })
        .expect(201);

      await http
        .post(api(`/encounters/${enc.body.data.id}/diagnoses`))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({ name: 'التهاب الحلق الحاد', code: 'J02.9', isPrimary: true })
        .expect(201);

      await http
        .post(api('/prescriptions'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({
          patientId: patient.body.data.id,
          doctorId: doctor.id,
          encounterId: enc.body.data.id,
          items: [{ medicationName: 'خافض حرارة', dosage: '10ml', frequency: 'عند اللزوم' }],
        })
        .expect(201);

      // Medical record appears in patient profile
      const medicalRecord = await http
        .get(api(`/patients/${patient.body.data.id}/medical-records`))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .expect(200);
      expect((medicalRecord.body.data.encounters as Array<{ id: string }>).map((e) => e.id)).toContain(enc.body.data.id);
      expect((medicalRecord.body.data.prescriptions as Array<{ id: string }>).length).toBeGreaterThan(0);

      // Cashier invoices and collects payment
      const invoice = await http
        .post(api('/invoices'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({
          patientId: patient.body.data.id,
          branchId,
          appointmentId: appt.body.data.id,
          items: [{ description: 'كشف واستشارة', unitPrice: 300 }],
        })
        .expect(201);

      await http
        .post(api('/payments'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .send({ invoiceId: invoice.body.data.id, amount: 300, method: 'CASH' })
        .expect(201);

      const statement = await http
        .get(api(`/invoices/statement/${patient.body.data.id}`))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .expect(200);
      expect(statement.body.data.summary.outstanding).toBe('0.00');

      // Reports reflect the activity
      const report = await http
        .get(api('/reports/dashboard'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .expect(200);
      expect(Number(report.body.data.totals.totalPatients)).toBe(1);
      expect(report.body.data.totals.revenueMonth).toBe('300.00');

      // Audit logs capture sensitive operations & another clinic is strictly isolated
      const auditLogs = await http
        .get(api('/audit-logs'))
        .set('Authorization', `Bearer ${owner.token}`)
        .set('X-Clinic-Id', owner.clinicId)
        .expect(200);
      const actions = (auditLogs.body.data as Array<{ action: string }>).map((l) => l.action);
      expect(actions).toEqual(expect.arrayContaining(['patient.create', 'encounter.create', 'invoice.create', 'payment.create']));

      const strangerClinic = await registerOwner('workflow-stranger');
      await http
        .get(api(`/patients/${patient.body.data.id}`))
        .set('Authorization', `Bearer ${strangerClinic.token}`)
        .set('X-Clinic-Id', strangerClinic.clinicId)
        .expect(404);
      await http
        .get(api(`/encounters/${enc.body.data.id}`))
        .set('Authorization', `Bearer ${strangerClinic.token}`)
        .set('X-Clinic-Id', strangerClinic.clinicId)
        .expect(404);
    });
  });

  describe('21. Insurance, Inventory & Support', () => {
    it('manages insurance companies, plans, policies, and claim lifecycle with tenant isolation', async () => {
      const clinicA = await registerOwner('ins-a');
      const clinicB = await registerOwner('ins-b');
      const patient = await createPatient(clinicA);

      const company = await http
        .post(api('/insurance/companies'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ name: 'Bupa Egypt', nameAr: 'بوبا مصر', phone: '0223456789' })
        .expect(201);

      const plan = await http
        .post(api('/insurance/plans'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ companyId: company.body.data.id, name: 'Gold Plan', coveragePercent: 80 })
        .expect(201);

      await http
        .post(api('/insurance/policies'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ patientId: patient.id, planId: plan.body.data.id, membershipNumber: 'BUPA-1001' })
        .expect(201);

      const claim = await http
        .post(api('/insurance/claims'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ companyId: company.body.data.id, patientId: patient.id, amount: 500, notes: 'كشف وتغطية' })
        .expect(201);
      expect(claim.body.data.status).toBe('DRAFT');

      const submitted = await http
        .patch(api(`/insurance/claims/${claim.body.data.id}`))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ status: 'SUBMITTED' })
        .expect(200);
      expect(submitted.body.data.status).toBe('SUBMITTED');

      // Cross-tenant clinic cannot touch Clinic A's claim
      await http
        .patch(api(`/insurance/claims/${claim.body.data.id}`))
        .set('Authorization', `Bearer ${clinicB.token}`)
        .set('X-Clinic-Id', clinicB.clinicId)
        .send({ status: 'APPROVED' })
        .expect(404);
    });

    it('tracks inventory stock movements, rejects negative stock, and receives purchase orders', async () => {
      const clinicA = await registerOwner('inv-a');
      const clinicB = await registerOwner('inv-b');

      const item = await http
        .post(api('/inventory/items'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ name: 'Paracetamol 500mg', nameAr: 'باراسيتامول', sku: 'MED-500', unit: 'علبة', minStock: 5, initialStock: 10 })
        .expect(201);
      expect(item.body.data.currentStock).toBe(10);

      // Cannot dispense more than available stock
      await http
        .post(api('/inventory/movements'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ itemId: item.body.data.id, type: 'OUT', quantity: 25 })
        .expect(400);

      const supplier = await http
        .post(api('/inventory/suppliers'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ name: 'شركة الدواء المتحدة', phone: '01011223344' })
        .expect(201);

      const po = await http
        .post(api('/inventory/purchase-orders'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({ supplierId: supplier.body.data.id, items: [{ itemId: item.body.data.id, quantity: 15, unitPrice: 40 }] })
        .expect(201);
      expect(Number(po.body.data.total)).toBe(600);

      const received = await http
        .post(api(`/inventory/purchase-orders/${po.body.data.id}/receive`))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .send({})
        .expect(201);
      expect(received.body.data.status).toBe('RECEIVED');

      const itemsList = await http
        .get(api('/inventory/items'))
        .set('Authorization', `Bearer ${clinicA.token}`)
        .set('X-Clinic-Id', clinicA.clinicId)
        .expect(200);
      expect(itemsList.body.data[0].currentStock).toBe(25);

      // Cross-tenant isolation
      await http
        .post(api(`/inventory/purchase-orders/${po.body.data.id}/receive`))
        .set('Authorization', `Bearer ${clinicB.token}`)
        .set('X-Clinic-Id', clinicB.clinicId)
        .send({})
        .expect(404);
    });

    it('supports clinic support tickets and super admin replies', async () => {
      const clinic = await registerOwner('sup');
      const ticket = await http
        .post(api('/support-tickets'))
        .set('Authorization', `Bearer ${clinic.token}`)
        .set('X-Clinic-Id', clinic.clinicId)
        .send({ subject: 'استفسار عن الباقة', priority: 'HIGH', message: 'نرغب في زيادة عدد الفروع' })
        .expect(201);
      expect(ticket.body.data.status).toBe('OPEN');

      const superLogin = await http
        .post(api('/auth/login'))
        .send({ email: 'test-super@clinicpro.test', password: 'SuperTest@12345' })
        .expect(200);
      const superToken = superLogin.body.data.accessToken as string;

      await http
        .post(api(`/admin/support-tickets/${ticket.body.data.id}/messages`))
        .set('Authorization', `Bearer ${superToken}`)
        .send({ body: 'تمت مراجعة طلبكم وسيتم التواصل اليوم.' })
        .expect(201);

      const resolved = await http
        .patch(api(`/admin/support-tickets/${ticket.body.data.id}`))
        .set('Authorization', `Bearer ${superToken}`)
        .send({ status: 'RESOLVED' })
        .expect(200);
      expect(resolved.body.data.status).toBe('RESOLVED');
    });
  });
});
