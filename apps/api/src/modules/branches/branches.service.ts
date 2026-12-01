import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';

@Injectable()
export class BranchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.branch.findMany({
      where: { clinicId, deletedAt: null, id: { in: tenant.branchIds.length ? tenant.branchIds : undefined } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateBranchDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const branch = await this.prisma.branch.create({
      data: {
        clinicId,
        name: dto.name,
        nameAr: dto.nameAr ?? null,
        phone: dto.phone ?? null,
        address: dto.address ?? null,
        governorate: dto.governorate ?? null,
        city: dto.city ?? null,
        workingHours: (dto.workingHours ?? {}) as never,
      },
    });
    await this.audit.log({ clinicId, actorId, action: 'branch.create', entityType: 'Branch', entityId: branch.id });
    return branch;
  }

  async getById(tenant: TenantContext, branchId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    this.tenantService.assertBranch(tenant, branchId);
    const branch = await this.prisma.branch.findFirst({ where: { id: branchId, clinicId, deletedAt: null } });
    if (!branch) throw new NotFoundException({ code: 'BRANCH_NOT_FOUND', message: 'الفرع غير موجود.' });
    return branch;
  }

  async update(tenant: TenantContext, actorId: string, branchId: string, dto: UpdateBranchDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, branchId);
    const updated = await this.prisma.branch.update({
      where: { id: branchId },
      data: { ...dto, workingHours: dto.workingHours !== undefined ? (dto.workingHours as never) : undefined },
    });
    await this.audit.log({ clinicId, actorId, action: 'branch.update', entityType: 'Branch', entityId: branchId });
    return updated;
  }

  async softDelete(tenant: TenantContext, actorId: string, branchId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, branchId);
    const updated = await this.prisma.branch.update({
      where: { id: branchId },
      data: { deletedAt: new Date(), isActive: false },
    });
    await this.audit.log({ clinicId, actorId, action: 'branch.delete', entityType: 'Branch', entityId: branchId });
    return updated;
  }
}
