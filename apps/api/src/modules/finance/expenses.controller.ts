import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/finance.dto';

@ApiTags('Expenses')
@ApiBearerAuth()
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  @Permissions(PERMISSIONS.EXPENSE_MANAGE)
  list(@CurrentTenant() tenant: TenantContext, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.expenses.list(tenant, { page: Number(page), pageSize: Number(pageSize) });
  }

  @Post()
  @Permissions(PERMISSIONS.EXPENSE_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateExpenseDto) {
    return this.expenses.create(tenant, user.id, dto);
  }
}
