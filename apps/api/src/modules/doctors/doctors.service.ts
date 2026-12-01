import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { CreateDoctorDto, CreateLeaveDto, CreateScheduleDto, CreateSpecialtyDto, UpdateDoctorDto } from './dto/doctor.dto';

const DOCTOR_INCLUDE = {
  specialties: { include: { specialty: true } },
  branches: { include: { branch: true } },
} as const;

@Injectable()
export class DoctorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { page?: number; pageSize?: number; search?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const search = query.search?.trim();
    const where: Prisma.DoctorWhereInput = {
      clinicId,
      deletedAt: null,
      ...(search ? { fullName: { contains: search, mode: 'insensitive' } } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.doctor.findMany({ where, include: DOCTOR_INCLUDE, orderBy: { fullName: 'asc' }, skip, take }),
      this.prisma.doctor.count({ where }),
    ]);
    return paginate(rows.map((d) => this.mapDoctor(d)), page, pageSize, total);
  }

  async getById(tenant: TenantContext, doctorId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const doctor = await this.prisma.doctor.findFirst({ where: { id: doctorId, clinicId, deletedAt: null }, include: DOCTOR_INCLUDE });
    if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'الطبيب غير موجود.' });
    return this.mapDoctor(doctor);
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateDoctorDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchIds?.length) {
      for (const branchId of dto.branchIds) this.tenantService.assertBranch(tenant, branchId);
    }
    const doctor = await this.prisma.$transaction(async (tx) => {
      const created = await tx.doctor.create({
        data: {
          clinicId,
          userId: dto.userId ?? null,
          fullName: dto.fullName,
          title: dto.title ?? null,
          phone: dto.phone ?? null,
          email: dto.email ?? null,
          qualifications: dto.qualifications ?? null,
          experienceYears: dto.experienceYears ?? null,
          consultationFee: dto.consultationFee !== undefined ? new Prisma.Decimal(dto.consultationFee) : null,
          durationMinutes: dto.durationMinutes ?? 15,
        },
      });
      if (dto.specialtyIds?.length) {
        await tx.doctorSpecialty.createMany({
          data: dto.specialtyIds.map((specialtyId, i) => ({ doctorId: created.id, specialtyId, isPrimary: i === 0 })),
        });
      }
      if (dto.branchIds?.length) {
        await tx.doctorBranch.createMany({
          data: dto.branchIds.map((branchId) => ({ doctorId: created.id, branchId })),
        });
      }
      return tx.doctor.findUniqueOrThrow({ where: { id: created.id }, include: DOCTOR_INCLUDE });
    });
    await this.audit.log({ clinicId, actorId, action: 'doctor.create', entityType: 'Doctor', entityId: doctor.id });
    return this.mapDoctor(doctor);
  }

  async update(tenant: TenantContext, actorId: string, doctorId: string, dto: UpdateDoctorDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, doctorId);
    const { specialtyIds, branchIds, consultationFee, ...rest } = dto;
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.doctor.update({
        where: { id: doctorId },
        data: { ...rest, ...(consultationFee !== undefined ? { consultationFee: new Prisma.Decimal(consultationFee) } : {}) },
      });
      if (specialtyIds !== undefined) {
        await tx.doctorSpecialty.deleteMany({ where: { doctorId } });
        if (specialtyIds.length) {
          await tx.doctorSpecialty.createMany({
            data: specialtyIds.map((specialtyId, i) => ({ doctorId, specialtyId, isPrimary: i === 0 })),
          });
        }
      }
      if (branchIds !== undefined) {
        await tx.doctorBranch.deleteMany({ where: { doctorId } });
        if (branchIds.length) {
          await tx.doctorBranch.createMany({ data: branchIds.map((branchId) => ({ doctorId, branchId })) });
        }
      }
      return tx.doctor.findUniqueOrThrow({ where: { id: doctorId }, include: DOCTOR_INCLUDE });
    });
    await this.audit.log({ clinicId, actorId, action: 'doctor.update', entityType: 'Doctor', entityId: doctorId });
    return this.mapDoctor(updated);
  }

  async getSchedule(tenant: TenantContext, doctorId: string) {
    await this.getById(tenant, doctorId);
    const [schedules, leaves] = await Promise.all([
      this.prisma.doctorSchedule.findMany({ where: { doctorId }, orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] }),
      this.prisma.doctorLeave.findMany({ where: { doctorId }, orderBy: { startsAt: 'desc' } }),
    ]);
    return { schedules, leaves };
  }

  async addSchedule(tenant: TenantContext, actorId: string, doctorId: string, dto: CreateScheduleDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, doctorId);
    const schedule = await this.prisma.doctorSchedule.create({
      data: { doctorId, branchId: dto.branchId ?? null, dayOfWeek: dto.dayOfWeek, startTime: dto.startTime, endTime: dto.endTime },
    });
    await this.audit.log({ clinicId, actorId, action: 'doctor.schedule_add', entityType: 'DoctorSchedule', entityId: schedule.id });
    return schedule;
  }

  async addLeave(tenant: TenantContext, actorId: string, doctorId: string, dto: CreateLeaveDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, doctorId);
    const leave = await this.prisma.doctorLeave.create({
      data: { doctorId, startsAt: new Date(dto.startsAt), endsAt: new Date(dto.endsAt), reason: dto.reason ?? null },
    });
    await this.audit.log({ clinicId, actorId, action: 'doctor.leave_add', entityType: 'DoctorLeave', entityId: leave.id });
    return leave;
  }

  async listSpecialties(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.specialty.findMany({
      where: { OR: [{ clinicId: null }, { clinicId }] },
      orderBy: { name: 'asc' },
    });
  }

  async createSpecialty(tenant: TenantContext, actorId: string, dto: CreateSpecialtyDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const specialty = await this.prisma.specialty.create({
      data: { clinicId, name: dto.name, nameAr: dto.nameAr ?? null },
    });
    await this.audit.log({ clinicId, actorId, action: 'specialty.create', entityType: 'Specialty', entityId: specialty.id });
    return specialty;
  }

  private mapDoctor(d: {
    id: string;
    clinicId: string;
    userId: string | null;
    fullName: string;
    title: string | null;
    phone: string | null;
    email: string | null;
    consultationFee: Prisma.Decimal | null;
    durationMinutes: number;
    isActive: boolean;
    createdAt: Date;
    specialties: Array<{ specialty: { id: string; name: string; nameAr: string | null } }>;
    branches: Array<{ branch: { id: string; name: string } }>;
  }) {
    return {
      id: d.id,
      clinicId: d.clinicId,
      userId: d.userId,
      fullName: d.fullName,
      title: d.title,
      phone: d.phone,
      email: d.email,
      consultationFee: d.consultationFee?.toFixed(2) ?? null,
      durationMinutes: d.durationMinutes,
      isActive: d.isActive,
      specialties: d.specialties.map((s) => s.specialty),
      branches: d.branches.map((b) => b.branch),
      createdAt: d.createdAt.toISOString(),
    };
  }
}
