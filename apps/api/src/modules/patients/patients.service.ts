import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { CreatePatientDto, UpdatePatientDto } from './dto/patient.dto';

@Injectable()
export class PatientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { page?: number; pageSize?: number; search?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const search = query.search?.trim();
    const conditions: Prisma.PatientWhereInput[] = [];
    if (tenant.branchIds.length) {
      conditions.push({ OR: [{ branchId: { in: tenant.branchIds } }, { branchId: null }] });
    }
    if (search) {
      conditions.push({
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search } },
          { mrn: { contains: search, mode: 'insensitive' } },
          { nationalId: { contains: search } },
        ],
      });
    }
    const where: Prisma.PatientWhereInput = {
      clinicId,
      deletedAt: null,
      ...(conditions.length ? { AND: conditions } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.patient.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.patient.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async getById(tenant: TenantContext, actorId: string, patientId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    this.tenantService.assertBranch(tenant, patient.branchId);
    // Medical record access is audited (sensitive health data).
    await this.audit.log({
      clinicId,
      actorId,
      action: 'patient.view',
      entityType: 'Patient',
      entityId: patientId,
    });
    return patient;
  }

  async create(tenant: TenantContext, actorId: string, dto: CreatePatientDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);

    // Sequential MRN per clinic, guarded by the unique constraint.
    const count = await this.prisma.patient.count({ where: { clinicId } });
    const mrn = `MRN-${String(count + 1).padStart(6, '0')}`;

    const patient = await this.prisma.patient.create({
      data: {
        clinicId,
        branchId: dto.branchId ?? null,
        mrn,
        fullName: dto.fullName,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        gender: dto.gender ?? null,
        nationalId: dto.nationalId ?? null,
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        address: dto.address ?? null,
        governorate: dto.governorate ?? null,
        city: dto.city ?? null,
        emergencyContactName: dto.emergencyContactName ?? null,
        emergencyContactPhone: dto.emergencyContactPhone ?? null,
        allergies: dto.allergies ?? null,
        chronicConditions: dto.chronicConditions ?? null,
        notes: dto.notes ?? null,
        createdById: actorId,
      },
    });
    await this.audit.log({ clinicId, actorId, action: 'patient.create', entityType: 'Patient', entityId: patient.id, metadata: { mrn } });
    return patient;
  }

  async update(tenant: TenantContext, actorId: string, patientId: string, dto: UpdatePatientDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, patientId);
    const { dateOfBirth, ...rest } = dto;
    const updated = await this.prisma.patient.update({
      where: { id: patientId },
      data: { ...rest, ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}) },
    });
    await this.audit.log({ clinicId, actorId, action: 'patient.update', entityType: 'Patient', entityId: patientId });
    return updated;
  }

  async softDelete(tenant: TenantContext, actorId: string, patientId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, patientId);
    const updated = await this.prisma.patient.update({ where: { id: patientId }, data: { deletedAt: new Date() } });
    await this.audit.log({ clinicId, actorId, action: 'patient.delete', entityType: 'Patient', entityId: patientId });
    return updated;
  }

  /** Aggregated medical record summary (encounters, prescriptions, lab, imaging). */
  async getMedicalRecords(tenant: TenantContext, actorId: string, patientId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, patientId);
    const [encounters, prescriptions, labOrders, imagingOrders, invoices] = await Promise.all([
      this.prisma.encounter.findMany({ where: { clinicId, patientId }, orderBy: { createdAt: 'desc' }, take: 50 }),
      this.prisma.prescription.findMany({ where: { clinicId, patientId }, orderBy: { createdAt: 'desc' }, take: 50, include: { items: true } }),
      this.prisma.labOrder.findMany({ where: { clinicId, patientId }, orderBy: { createdAt: 'desc' }, take: 50, include: { items: true, results: true } }),
      this.prisma.imagingOrder.findMany({ where: { clinicId, patientId }, orderBy: { createdAt: 'desc' }, take: 50 }),
      this.prisma.invoice.findMany({ where: { clinicId, patientId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    return { encounters, prescriptions, labOrders, imagingOrders, invoices };
  }
}
