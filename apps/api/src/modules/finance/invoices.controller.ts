import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/finance.dto';

@ApiTags('Invoices')
@ApiBearerAuth()
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get()
  @Permissions(PERMISSIONS.INVOICE_VIEW)
  list(@CurrentTenant() tenant: TenantContext, @Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('status') status?: string, @Query('patientId') patientId?: string) {
    return this.invoices.list(tenant, { page: Number(page), pageSize: Number(pageSize), status, patientId });
  }

  @Post()
  @Permissions(PERMISSIONS.INVOICE_CREATE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateInvoiceDto) {
    return this.invoices.create(tenant, user.id, dto);
  }

  @Get('statement/:patientId')
  @Permissions(PERMISSIONS.INVOICE_VIEW)
  statement(@CurrentTenant() tenant: TenantContext, @Param('patientId') patientId: string) {
    return this.invoices.statement(tenant, patientId);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.INVOICE_VIEW)
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.invoices.getById(tenant, id);
  }

  @Post(':id/cancel')
  @Permissions(PERMISSIONS.INVOICE_CANCEL)
  cancel(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.invoices.cancel(tenant, user.id, id);
  }
}
