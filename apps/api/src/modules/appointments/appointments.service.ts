import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { localDayBounds, localWeekday, zonedTimeToUtc } from '../../common/utils/timezone';
import { AddToWaitingListDto, ChangeStatusDto, CreateAppointmentDto, UpdateAppointmentDto } from './dto/appointment.dto';

const ACTIVE_STATUSES: AppointmentStatus[] = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'];

const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ['CONFIRMED', 'CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  CHECKED_IN: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(
    tenant: TenantContext,
    query: { page?: number; pageSize?: number; doctorId?: string; branchId?: string; status?: string; from?: string; to?: string; patientId?: string },
  ) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.AppointmentWhereInput = {
      clinicId,
      // Branch scope: restricted users see their branches plus clinic-level (branch-less) records.
      ...(tenant.branchIds.length
        ? { OR: [{ branchId: { in: tenant.branchIds } }, { branchId: null }] }
        : {}),
      ...(query.doctorId ? { doctorId: query.doctorId } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(query.patientId ? { patientId: query.patientId } : {}),
      ...(query.status ? { status: query.status as AppointmentStatus } : {}),
      ...(query.from || query.to
        ? {
            startsAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.appointment.findMany({
        where,
        include: { patient: true, doctor: true, branch: true },
        orderBy: { startsAt: 'asc' },
        skip,
        take,
      }),
      this.prisma.appointment.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async getById(tenant: TenantContext, appointmentId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, clinicId },
      include: { patient: true, doctor: true, branch: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
    });
    if (!appointment) throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'الموعد غير موجود.' });
    this.tenantService.assertBranch(tenant, appointment.branchId);
    return appointment;
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateAppointmentDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) {
      throw new BadRequestException({ code: 'INVALID_TIME_RANGE', message: 'وقت انتهاء الموعد يجب أن يكون بعد وقت البدء.' });
    }
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);
    await this.assertReferences(clinicId, dto);

    try {
      const appointment = await this.prisma.$transaction(async (tx) => {
        await this.assertNoConflict(tx, clinicId, dto.doctorId ?? null, startsAt, endsAt);
        const created = await tx.appointment.create({
          data: {
            clinicId,
            branchId: dto.branchId ?? null,
            patientId: dto.patientId,
            doctorId: dto.doctorId ?? null,
            serviceId: dto.serviceId ?? null,
            startsAt,
            endsAt,
            status: 'PENDING',
            reason: dto.reason ?? null,
            notes: dto.notes ?? null,
            createdById: actorId,
          },
          include: { patient: true, doctor: true },
        });
        await tx.appointmentStatusHistory.create({
          data: { appointmentId: created.id, fromStatus: null, toStatus: 'PENDING', changedById: actorId },
        });
        return created;
      });
      await this.audit.log({ clinicId, actorId, action: 'appointment.create', entityType: 'Appointment', entityId: appointment.id });
      return appointment;
    } catch (err) {
      if (err instanceof ConflictException || err instanceof BadRequestException) throw err;
      // DB exclusion constraint (23P01) is the final guard against race conditions.
      if ((err as { code?: string }).code === '23P01' || (err as { code?: string }).code === 'P2002') {
        throw new ConflictException({ code: 'APPOINTMENT_CONFLICT', message: 'يوجد موعد متعارض لهذا الطبيب في نفس الوقت.' });
      }
      throw err;
    }
  }

  async update(tenant: TenantContext, actorId: string, appointmentId: string, dto: UpdateAppointmentDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.getById(tenant, appointmentId);
    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(existing.status)) {
      throw new BadRequestException({ code: 'APPOINTMENT_CLOSED', message: 'لا يمكن تعديل موعد مغلق.' });
    }
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : existing.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : existing.endsAt;
    if (endsAt <= startsAt) {
      throw new BadRequestException({ code: 'INVALID_TIME_RANGE', message: 'وقت انتهاء الموعد يجب أن يكون بعد وقت البدء.' });
    }
    const doctorId = dto.doctorId ?? existing.doctorId;
    await this.assertReferences(clinicId, {
      patientId: dto.patientId ?? existing.patientId,
      doctorId: doctorId ?? undefined,
      branchId: dto.branchId ?? existing.branchId ?? undefined,
      serviceId: dto.serviceId ?? existing.serviceId ?? undefined,
    });

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        await this.assertNoConflict(tx, clinicId, doctorId, startsAt, endsAt, appointmentId);
        return tx.appointment.update({
          where: { id: appointmentId },
          data: {
            patientId: dto.patientId ?? existing.patientId,
            doctorId,
            branchId: dto.branchId ?? existing.branchId,
            serviceId: dto.serviceId ?? existing.serviceId,
            startsAt,
            endsAt,
            reason: dto.reason ?? existing.reason,
            notes: dto.notes ?? existing.notes,
          },
          include: { patient: true, doctor: true },
        });
      });
      await this.audit.log({ clinicId, actorId, action: 'appointment.update', entityType: 'Appointment', entityId: appointmentId });
      return updated;
    } catch (err) {
      if (err instanceof ConflictException || err instanceof BadRequestException) throw err;
      if ((err as { code?: string }).code === '23P01' || (err as { code?: string }).code === 'P2002') {
        throw new ConflictException({ code: 'APPOINTMENT_CONFLICT', message: 'يوجد موعد متعارض لهذا الطبيب في نفس الوقت.' });
      }
      throw err;
    }
  }

  async changeStatus(tenant: TenantContext, actorId: string, appointmentId: string, dto: ChangeStatusDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.getById(tenant, appointmentId);
    const allowed = ALLOWED_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException({
        code: 'INVALID_TRANSITION',
        message: `لا يمكن الانتقال من حالة ${existing.status} إلى ${dto.status}.`,
      });
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: dto.status },
        include: { patient: true, doctor: true },
      });
      await tx.appointmentStatusHistory.create({
        data: { appointmentId, fromStatus: existing.status, toStatus: dto.status, changedById: actorId, notes: dto.notes ?? null },
      });
      return next;
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'appointment.status_change',
      entityType: 'Appointment',
      entityId: appointmentId,
      metadata: { from: existing.status, to: dto.status },
    });
    return updated;
  }

  /**
   * Builds a tenant context for a patient acting on their own record.
   * Branch scope is intentionally limited to the clinic's active branches; the
   * patient id itself is never taken from the request (see PortalService).
   */
  async buildPatientTenant(clinicId: string, userId: string): Promise<TenantContext> {
    const branches = await this.prisma.branch.findMany({
      where: { clinicId, isActive: true, deletedAt: null },
      select: { id: true },
    });
    return {
      userId,
      clinicId,
      branchIds: branches.map((branch) => branch.id),
      roles: ['patient'],
      permissions: [],
      isPlatformAdmin: false,
    };
  }

  /** Free slots for a doctor on a given date (Africa/Cairo), from schedule minus bookings. */
  async availability(tenant: TenantContext, doctorId: string, date: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const doctor = await this.prisma.doctor.findFirst({ where: { id: doctorId, clinicId, deletedAt: null } });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'الطبيب غير موجود.' });

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException({ code: 'INVALID_DATE', message: 'صيغة التاريخ يجب أن تكون YYYY-MM-DD.' });
    }
    // Clinic timezone is Africa/Cairo; DST-safe conversion from wall clock to UTC.
    const { dayStart, dayEnd } = localDayBounds(date);
    const weekday = localWeekday(date);
    const [schedules, booked, leaves] = await Promise.all([
      this.prisma.doctorSchedule.findMany({ where: { doctorId, dayOfWeek: weekday } }),
      this.prisma.appointment.findMany({
        where: { clinicId, doctorId, status: { in: ACTIVE_STATUSES }, startsAt: { lt: dayEnd }, endsAt: { gt: dayStart } },
        select: { startsAt: true, endsAt: true },
      }),
      this.prisma.doctorLeave.findMany({ where: { doctorId, startsAt: { lte: dayEnd }, endsAt: { gte: dayStart } } }),
    ]);

    if (leaves.length > 0) return { doctorId, date, slots: [], onLeave: true };

    const slots: Array<{ startsAt: string; endsAt: string }> = [];
    const now = new Date();
    for (const schedule of schedules) {
      // Schedule times are wall-clock times in the clinic timezone.
      let cursor = zonedTimeToUtc(date, schedule.startTime);
      const windowEnd = zonedTimeToUtc(date, schedule.endTime);
      const duration = doctor.durationMinutes * 60 * 1000;
      while (cursor.getTime() + duration <= windowEnd.getTime()) {
        const slotEnd = new Date(cursor.getTime() + duration);
        const conflict = booked.some((b) => cursor < b.endsAt && slotEnd > b.startsAt);
        if (!conflict && cursor > now) {
          slots.push({ startsAt: cursor.toISOString(), endsAt: slotEnd.toISOString() });
        }
        cursor = new Date(cursor.getTime() + duration);
      }
    }
    slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return { doctorId, date, slots, onLeave: false };
  }

  async addToWaitingList(tenant: TenantContext, actorId: string, dto: AddToWaitingListDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    const position = (await this.prisma.waitingList.count({ where: { clinicId, status: 'WAITING' } })) + 1;
    const entry = await this.prisma.waitingList.create({
      data: { clinicId, branchId: dto.branchId ?? null, patientId: dto.patientId, doctorId: dto.doctorId ?? null, position, status: 'WAITING' },
    });
    await this.audit.log({ clinicId, actorId, action: 'waiting_list.add', entityType: 'WaitingList', entityId: entry.id });
    return entry;
  }

  async listWaitingList(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.waitingList.findMany({
      where: { clinicId, status: 'WAITING' },
      orderBy: { position: 'asc' },
      include: { patient: true },
    });
  }

  private async assertReferences(
    clinicId: string,
    dto: { patientId: string; doctorId?: string; branchId?: string; serviceId?: string },
  ): Promise<void> {
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود في هذه العيادة.' });
    if (dto.doctorId) {
      const doctor = await this.prisma.doctor.findFirst({ where: { id: dto.doctorId, clinicId, deletedAt: null } });
      if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'الطبيب غير موجود في هذه العيادة.' });
    }
    if (dto.branchId) {
      const branch = await this.prisma.branch.findFirst({ where: { id: dto.branchId, clinicId, deletedAt: null, isActive: true } });
      if (!branch) throw new NotFoundException({ code: 'BRANCH_NOT_FOUND', message: 'الفرع غير موجود أو غير نشط.' });
    }
    if (dto.serviceId) {
      const service = await this.prisma.medicalService.findFirst({ where: { id: dto.serviceId, clinicId, deletedAt: null } });
      if (!service) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'الخدمة غير موجودة.' });
    }
  }

  private async assertNoConflict(
    tx: Prisma.TransactionClient,
    clinicId: string,
    doctorId: string | null,
    startsAt: Date,
    endsAt: Date,
    excludeId?: string,
  ): Promise<void> {
    if (!doctorId) return;
    const conflict = await tx.appointment.findFirst({
      where: {
        clinicId,
        doctorId,
        status: { in: ACTIVE_STATUSES },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictException({ code: 'APPOINTMENT_CONFLICT', message: 'يوجد موعد متعارض لهذا الطبيب في نفس الوقت.' });
    }
  }
}
