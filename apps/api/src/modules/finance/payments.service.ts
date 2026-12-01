import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { round2, toDecimal } from '../../common/utils/money';
import { CreatePaymentDto } from './dto/finance.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { page?: number; pageSize?: number; invoiceId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.PaymentWhereInput = {
      clinicId,
      ...(query.invoiceId ? { invoiceId: query.invoiceId } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.payment.findMany({ where, include: { invoice: true }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.payment.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  /**
   * Records a payment atomically: payment row + invoice totals + cashbox movement.
   * Idempotency-Key makes retries safe — a replay returns the original payment.
   */
  async create(tenant: TenantContext, actorId: string, dto: CreatePaymentDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const amount = round2(toDecimal(dto.amount));

    if (dto.idempotencyKey) {
      const existing = await this.prisma.payment.findFirst({
        where: { clinicId, idempotencyKey: dto.idempotencyKey },
        include: { invoice: true },
      });
      if (existing) return existing;
    }

    const invoice = await this.prisma.invoice.findFirst({ where: { id: dto.invoiceId, clinicId } });
    if (!invoice) throw new NotFoundException({ code: 'INVOICE_NOT_FOUND', message: 'الفاتورة غير موجودة.' });
    this.tenantService.assertBranch(tenant, invoice.branchId);
    if (invoice.status === 'CANCELLED' || invoice.status === 'REFUNDED') {
      throw new BadRequestException({ code: 'INVOICE_CLOSED', message: 'لا يمكن الدفع على فاتورة مغلقة.' });
    }
    if (amount.gt(invoice.balance)) {
      throw new BadRequestException({
        code: 'OVERPAYMENT',
        message: `مبلغ الدفع (${amount.toFixed(2)}) يتجاوز المتبقي (${invoice.balance.toFixed(2)}).`,
      });
    }
    if (dto.cashboxId) {
      const cashbox = await this.prisma.cashbox.findFirst({ where: { id: dto.cashboxId, clinicId, isActive: true } });
      if (!cashbox) throw new NotFoundException({ code: 'CASHBOX_NOT_FOUND', message: 'الخزينة غير موجودة أو غير نشطة.' });
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const payment = await tx.payment.create({
          data: {
            clinicId,
            branchId: invoice.branchId,
            invoiceId: invoice.id,
            amount,
            method: dto.method,
            status: 'COMPLETED',
            reference: dto.reference ?? null,
            idempotencyKey: dto.idempotencyKey ?? null,
            cashboxId: dto.cashboxId ?? null,
            receivedById: actorId,
            notes: dto.notes ?? null,
          },
          include: { invoice: true },
        });

        const newPaid = round2(invoice.paidAmount.add(amount));
        const newBalance = round2(invoice.total.sub(newPaid));
        const newStatus = newBalance.eq(0) ? 'PAID' : 'PARTIALLY_PAID';
        await tx.invoice.update({
          where: { id: invoice.id },
          data: { paidAmount: newPaid, balance: newBalance, status: newStatus },
        });

        if (dto.cashboxId) {
          const cashbox = await tx.cashbox.findUniqueOrThrow({ where: { id: dto.cashboxId } });
          const newBalanceCash = round2(cashbox.currentBalance.add(amount));
          await tx.cashbox.update({ where: { id: dto.cashboxId }, data: { currentBalance: newBalanceCash } });
          await tx.cashTransaction.create({
            data: {
              clinicId,
              branchId: invoice.branchId,
              cashboxId: dto.cashboxId,
              paymentId: payment.id,
              type: 'INCOME',
              amount,
              balanceAfter: newBalanceCash,
              description: `دفعة فاتورة ${invoice.number}`,
              createdById: actorId,
            },
          });
        }

        await this.audit.log({
          clinicId,
          actorId,
          action: 'payment.create',
          entityType: 'Payment',
          entityId: payment.id,
          metadata: { invoiceId: invoice.id, amount: amount.toFixed(2), method: dto.method },
        });
        return payment;
      });
    } catch (err) {
      // Concurrent duplicate idempotency key → return the winner's payment.
      if ((err as { code?: string }).code === 'P2002' && dto.idempotencyKey) {
        const existing = await this.prisma.payment.findFirst({
          where: { clinicId, idempotencyKey: dto.idempotencyKey },
          include: { invoice: true },
        });
        if (existing) return existing;
      }
      throw err;
    }
  }
}
