import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatusDto } from '../appointments/dto/appointment.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AppointmentsService } from '../appointments/appointments.service';
import { createHash } from 'node:crypto';

export interface PortalLinkDto {
  mrn: string;
  /** Registered phone number of the patient record. */
  phone: string;
}

export interface PortalBookingDto {
  clinicId: string;
  doctorId: string;
  serviceId?: string;
  startsAt: string;
  endsAt: string;
  reason?: string;
}

const PATIENT_ROLE = 'patient';

/**
 * Patient self-service ("portal") API.
 *
 * Security model:
 * - A request never supplies a patientId: every query is scoped by the
 *   authenticated user's linked patient records (`Patient.userId`).
 * - Linking a record requires the MRN **and** the registered phone, is
 *   rate-limited, and is written to the audit log.
 * - Medical reads/writes are audited like staff access.
 */
@Injectable()
export class PortalService {
  private readonly logger = new Logger(PortalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly appointments: AppointmentsService,
  ) {}

  /** Links the signed-in user to a patient record using MRN + registered phone. */
  async link(userId: string, dto: PortalLinkDto) {
    const mrn = dto.mrn.trim();
    const phone = dto.phone.trim();

    const candidates = await this.prisma.patient.findMany({
      where: { mrn, deletedAt: null },
      select: { id: true, clinicId: true, phone: true, userId: true },
    });
    const match = candidates.find((candidate) => candidate.phone === phone);
    if (!match) {
      this.logger.warn('portal link attempt rejected', { reason: 'NO_MATCH', mrnHash: this.hash(mrn) });
      throw new NotFoundException({
        code: 'PATIENT_NOT_FOUND',
        message: 'لم نجد سجلاً مطابقًا لرقم الملف والهاتف المُدخلين. تواصل مع العيادة للتأكد من بياناتك.',
      });
    }
    if (match.userId && match.userId !== userId) {
      throw new ConflictException({
        code: 'PATIENT_ALREADY_LINKED',
        message: 'هذا الملف الطبي مرتبط بحساب آخر. تواصل مع العيادة لتحديث بيانات الاتصال.',
      });
    }

    const patient = await this.prisma.patient.update({
      where: { id: match.id },
      data: { userId },
      select: { id: true, mrn: true, fullName: true, clinicId: true, clinic: { select: { name: true, nameAr: true } } },
    });

    await this.audit.log({
      clinicId: match.clinicId,
      actorId: userId,
      action: 'portal.patient_linked',
      entityType: 'Patient',
      entityId: match.id,
      metadata: { channel: 'SELF_SERVICE', mrnHash: this.hash(mrn) },
    });

    // Give the account the patient role so permission-aware clients can detect it.
    const patientRole = await this.prisma.role.findFirst({
      where: { name: PATIENT_ROLE, isSystem: true, clinicId: null },
      select: { id: true },
    });
    if (patientRole) {
      const existingRole = await this.prisma.userRole.findFirst({
        where: { userId, roleId: patientRole.id, clinicMemberId: null, branchId: null },
        select: { id: true },
      });
      if (!existingRole) {
        await this.prisma.userRole.create({ data: { userId, roleId: patientRole.id } });
      }
    }

    return patient;
  }

  /** Patient profiles linked to the signed-in account. */
  async myProfiles(userId: string) {
    const records = await this.prisma.patient.findMany({
      where: { userId, deletedAt: null },
      select: {
        id: true,
        mrn: true,
        fullName: true,
        dateOfBirth: true,
        gender: true,
        clinicId: true,
        clinic: { select: { id: true, name: true, nameAr: true, phone: true, governorate: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return records;
  }

  private async requirePatient(userId: string, patientId?: string) {
    const where = patientId
      ? { id: patientId, userId, deletedAt: null }
      : { userId, deletedAt: null };
    const patient = await this.prisma.patient.findFirst({
      where,
      select: { id: true, clinicId: true, mrn: true, fullName: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!patient) {
      throw new ForbiddenException({
        code: 'PORTAL_NOT_LINKED',
        message: 'هذا الحساب غير مرتبط بملف طبي. استخدم شاشة ربط الملف أولًا.',
      });
    }
    return patient;
  }

  async listAppointments(userId: string, scope: 'upcoming' | 'past' | 'all' = 'upcoming') {
    // Fail closed: an account with no linked record gets a clear, auditable error
    // instead of silently returning an empty list.
    await this.requirePatient(userId);
    const patients = await this.prisma.patient.findMany({
      where: { userId, deletedAt: null },
      select: { id: true },
    });
    const patientIds = patients.map((patient) => patient.id);
    if (patientIds.length === 0) return [];
    const now = new Date();

    return this.prisma.appointment.findMany({
      where: {
        patientId: { in: patientIds },
        ...(scope === 'upcoming' ? { startsAt: { gte: now }, status: { notIn: ['CANCELLED', 'NO_SHOW', 'COMPLETED'] } } : {}),
        ...(scope === 'past' ? { OR: [{ startsAt: { lt: now } }, { status: { in: ['CANCELLED', 'NO_SHOW', 'COMPLETED'] } }] } : {}),
      },
      orderBy: { startsAt: scope === 'past' ? 'desc' : 'asc' },
      take: 100,
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        status: true,
        reason: true,
        clinic: { select: { id: true, name: true, nameAr: true } },
        doctor: { select: { id: true, fullName: true } },
        branch: { select: { id: true, name: true } },
      },
    });
  }

  /** Books an appointment for the signed-in patient (server-side conflict checks). */
  async book(userId: string, dto: PortalBookingDto) {
    const patient = await this.requirePatient(userId);
    if (patient.clinicId !== dto.clinicId) {
      throw new ForbiddenException({
        code: 'PORTAL_CLINIC_FORBIDDEN',
        message: 'لا يمكن الحجز في عيادة أخرى من هذا الحساب.',
      });
    }

    const tenant = await this.appointments.buildPatientTenant(dto.clinicId, userId);
    try {
      const appointment = await this.appointments.create(tenant, userId, {
        patientId: patient.id,
        doctorId: dto.doctorId,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        ...(dto.serviceId ? { serviceId: dto.serviceId } : {}),
        ...(dto.reason ? { reason: dto.reason } : {}),
      });

      await this.audit.log({
        clinicId: dto.clinicId,
        actorId: userId,
        action: 'portal.appointment_booked',
        entityType: 'Appointment',
        entityId: appointment.id,
        metadata: { channel: 'SELF_SERVICE' },
      });
      return appointment;
    } catch (error) {
      if (error instanceof ConflictException || error instanceof BadRequestException) throw error;
      throw error;
    }
  }

  async cancelAppointment(userId: string, appointmentId: string, reason?: string) {
    const patient = await this.requirePatient(userId);
    const existing = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, patientId: patient.id },
      select: { id: true, clinicId: true, status: true, startsAt: true },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'الموعد غير موجود.' });
    }
    if (['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(existing.status)) {
      throw new BadRequestException({ code: 'APPOINTMENT_CLOSED', message: 'لا يمكن إلغاء موعد منتهٍ.' });
    }

    const tenant = await this.appointments.buildPatientTenant(existing.clinicId, userId);
    const updated = await this.appointments.changeStatus(tenant, userId, appointmentId, {
      status: AppointmentStatusDto.CANCELLED,
      ...(reason ? { notes: reason } : {}),
    });
    await this.audit.log({
      clinicId: existing.clinicId,
      actorId: userId,
      action: 'portal.appointment_cancelled',
      entityType: 'Appointment',
      entityId: appointmentId,
      metadata: { channel: 'SELF_SERVICE' },
    });
    return updated;
  }

  /** Authorised read of the patient's own prescriptions (dosages are doctor-authored). */
  async listPrescriptions(userId: string) {
    const patient = await this.requirePatient(userId);
    const prescriptions = await this.prisma.prescription.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { items: true, doctor: { select: { fullName: true } } },
    });
    await this.audit.log({
      clinicId: patient.clinicId,
      actorId: userId,
      action: 'portal.prescriptions_view',
      entityType: 'Patient',
      entityId: patient.id,
      metadata: { count: prescriptions.length },
    });
    return prescriptions;
  }

  async listInvoices(userId: string) {
    const patient = await this.requirePatient(userId);
    return this.prisma.invoice.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        number: true,
        status: true,
        total: true,
        paidAmount: true,
        balance: true,
        issuedAt: true,
        currency: true,
        items: { select: { id: true, description: true, quantity: true, unitPrice: true, lineTotal: true } },
      },
    });
  }

  async listLabResults(userId: string) {
    const patient = await this.requirePatient(userId);
    const orders = await this.prisma.labOrder.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        items: { select: { id: true, testName: true } },
        results: { select: { id: true, testName: true, value: true, unit: true, referenceRange: true, isAbnormal: true, createdAt: true } },
      },
    });
    await this.audit.log({
      clinicId: patient.clinicId,
      actorId: userId,
      action: 'portal.lab_results_view',
      entityType: 'Patient',
      entityId: patient.id,
      metadata: { count: orders.length },
    });
    return orders;
  }

  async listEncounters(userId: string) {
    const patient = await this.requirePatient(userId);
    return this.prisma.encounter.findMany({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        status: true,
        chiefComplaint: true,
        treatmentPlan: true,
        createdAt: true,
        doctor: { select: { fullName: true } },
        diagnoses: { select: { id: true, diagnosis: { select: { code: true, name: true, nameAr: true } } } },
      },
    });
  }

  async listNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, title: true, body: true, readAt: true, createdAt: true },
    });
  }

  /** Clinic doctors for the booking screen. */
  async listDoctors(userId: string, clinicId: string) {
    await this.assertOwnClinic(userId, clinicId);
    return this.prisma.doctor.findMany({
      where: { clinicId, deletedAt: null, isActive: true },
      select: {
        id: true,
        fullName: true,
        title: true,
        consultationFee: true,
        durationMinutes: true,
        specialties: { select: { specialty: { select: { id: true, name: true } } } },
      },
      orderBy: { fullName: 'asc' },
    });
  }

  async availability(userId: string, doctorId: string, date: string) {
    const doctor = await this.prisma.doctor.findFirst({
      where: { id: doctorId, deletedAt: null },
      select: { id: true, clinicId: true },
    });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'الطبيب غير موجود.' });
    await this.assertOwnClinic(userId, doctor.clinicId);
    const tenant = await this.appointments.buildPatientTenant(doctor.clinicId, userId);
    return this.appointments.availability(tenant, doctorId, date);
  }

  private async assertOwnClinic(userId: string, clinicId: string): Promise<void> {
    const linked = await this.prisma.patient.findFirst({
      where: { userId, clinicId, deletedAt: null },
      select: { id: true },
    });
    if (!linked) {
      throw new ForbiddenException({
        code: 'PORTAL_CLINIC_FORBIDDEN',
        message: 'لا تملك صلاحية الوصول إلى بيانات هذه العيادة.',
      });
    }
  }

  /** Non-reversible reference used for audit metadata (never store raw identifiers). */
  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex').slice(0, 16);
  }
}
