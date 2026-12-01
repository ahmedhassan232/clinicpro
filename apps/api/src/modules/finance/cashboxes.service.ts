import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { round2, toDecimal } from '../../common/utils/money';
import { CreateCashboxDto } from './dto/finance.dto';

@Injectable()
export class CashboxesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.cashbox.findMany({ where: { clinicId }, orderBy: { createdAt: 'asc' } });
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateCashboxDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);
    const opening = round2(toDecimal(dto.openingBalance ?? 0));
    const cashbox = await this.prisma.$transaction(async (tx) => {
      const created = await tx.cashbox.create({
        data: { clinicId, branchId: dto.branchId ?? null, name: dto.name, openingBalance: opening, currentBalance: opening },
      });
      if (opening.gt(0)) {
        await tx.cashTransaction.create({
          data: {
            clinicId,
            branchId: dto.branchId ?? null,
            cashboxId: created.id,
            type: 'OPENING',
            amount: opening,
            balanceAfter: opening,
            description: 'رصيد افتتاحي',
            createdById: actorId,
          },
        });
      }
      return created;
    });
    await this.audit.log({ clinicId, actorId, action: 'cashbox.create', entityType: 'Cashbox', entityId: cashbox.id });
    return cashbox;
  }

  async transactions(tenant: TenantContext, cashboxId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const cashbox = await this.prisma.cashbox.findFirst({ where: { id: cashboxId, clinicId } });
    if (!cashbox) throw new NotFoundException({ code: 'CASHBOX_NOT_FOUND', message: 'الخزينة غير موجودة.' });
    return this.prisma.cashTransaction.findMany({
      where: { clinicId, cashboxId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}
