import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { page?: number; pageSize?: number; search?: string; activeOnly?: boolean }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const search = query.search?.trim();
    const where: Prisma.MedicalServiceWhereInput = {
      clinicId,
      deletedAt: null,
      ...(query.activeOnly ? { isActive: true } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.medicalService.findMany({ where, orderBy: { name: 'asc' }, skip, take }),
      this.prisma.medicalService.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateServiceDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);
    const service = await this.prisma.medicalService.create({
      data: {
        clinicId,
        branchId: dto.branchId ?? null,
        specialtyId: dto.specialtyId ?? null,
        doctorId: dto.doctorId ?? null,
        name: dto.name,
        nameAr: dto.nameAr ?? null,
        description: dto.description ?? null,
        price: new Prisma.Decimal(dto.price),
        durationMinutes: dto.durationMinutes ?? 15,
      },
    });
    await this.audit.log({ clinicId, actorId, action: 'service.create', entityType: 'MedicalService', entityId: service.id });
    return service;
  }

  async update(tenant: TenantContext, actorId: string, serviceId: string, dto: UpdateServiceDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.medicalService.findFirst({ where: { id: serviceId, clinicId, deletedAt: null } });
    if (!existing) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'الخدمة غير موجودة.' });
    const { price, ...rest } = dto;
    const updated = await this.prisma.medicalService.update({
      where: { id: serviceId },
      data: { ...rest, ...(price !== undefined ? { price: new Prisma.Decimal(price) } : {}) },
    });
    await this.audit.log({ clinicId, actorId, action: 'service.update', entityType: 'MedicalService', entityId: serviceId });
    return updated;
  }

  async softDelete(tenant: TenantContext, actorId: string, serviceId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.medicalService.findFirst({ where: { id: serviceId, clinicId, deletedAt: null } });
    if (!existing) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'الخدمة غير موجودة.' });
    const updated = await this.prisma.medicalService.update({ where: { id: serviceId }, data: { deletedAt: new Date(), isActive: false } });
    await this.audit.log({ clinicId, actorId, action: 'service.delete', entityType: 'MedicalService', entityId: serviceId });
    return updated;
  }
}
