import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/finance.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get()
  @Permissions(PERMISSIONS.INVOICE_VIEW)
  list(@CurrentTenant() tenant: TenantContext, @Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('invoiceId') invoiceId?: string) {
    return this.payments.list(tenant, { page: Number(page), pageSize: Number(pageSize), invoiceId });
  }

  @Post()
  @Permissions(PERMISSIONS.PAYMENT_CREATE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreatePaymentDto) {
    return this.payments.create(tenant, user.id, dto);
  }
}
