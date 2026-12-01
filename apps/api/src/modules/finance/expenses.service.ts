import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { CreateExpenseDto } from './dto/finance.dto';

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { page?: number; pageSize?: number }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.ExpenseWhereInput = { clinicId };
    const [data, total] = await Promise.all([
      this.prisma.expense.findMany({ where, orderBy: { expenseDate: 'desc' }, skip, take }),
      this.prisma.expense.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateExpenseDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);
    const expense = await this.prisma.expense.create({
      data: {
        clinicId,
        branchId: dto.branchId ?? null,
        cashboxId: dto.cashboxId ?? null,
        category: dto.category,
        description: dto.description,
        amount: new Prisma.Decimal(dto.amount),
        expenseDate: new Date(dto.expenseDate),
        receiptUrl: dto.receiptUrl ?? null,
        createdById: actorId,
      },
    });
    await this.audit.log({ clinicId, actorId, action: 'expense.create', entityType: 'Expense', entityId: expense.id });
    return expense;
  }
}
