import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { round2, toDecimal } from '../../common/utils/money';
import { CreateRefundDto } from './dto/finance.dto';

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async create(tenant: TenantContext, actorId: string, dto: CreateRefundDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const invoice = await this.prisma.invoice.findFirst({ where: { id: dto.invoiceId, clinicId } });
    if (!invoice) throw new NotFoundException({ code: 'INVOICE_NOT_FOUND', message: 'الفاتورة غير موجودة.' });
    const amount = round2(toDecimal(dto.amount));
    if (amount.gt(invoice.paidAmount)) {
      throw new BadRequestException({ code: 'REFUND_TOO_HIGH', message: 'مبلغ الاسترداد يتجاوز المدفوع.' });
    }
    const refund = await this.prisma.$transaction(async (tx) => {
      const created = await tx.refund.create({
        data: {
          clinicId,
          invoiceId: invoice.id,
          paymentId: dto.paymentId ?? null,
          amount,
          reason: dto.reason ?? null,
          status: 'COMPLETED',
          approvedById: actorId,
          createdById: actorId,
        },
      });
      const newPaid = round2(invoice.paidAmount.sub(amount));
      const newBalance = round2(invoice.total.sub(newPaid));
      const newStatus = newPaid.eq(0) ? 'ISSUED' : newBalance.eq(0) ? 'PAID' : 'PARTIALLY_PAID';
      await tx.invoice.update({ where: { id: invoice.id }, data: { paidAmount: newPaid, balance: newBalance, status: newStatus } });
      return created;
    });
    await this.audit.log({ clinicId, actorId, action: 'refund.create', entityType: 'Refund', entityId: refund.id, metadata: { amount: amount.toFixed(2) } });
    return refund;
  }

  async list(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.refund.findMany({ where: { clinicId }, orderBy: { createdAt: 'desc' }, take: 100, include: { invoice: true } });
  }
}
