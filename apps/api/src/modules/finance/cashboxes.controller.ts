import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { CashboxesService } from './cashboxes.service';
import { CreateCashboxDto } from './dto/finance.dto';

@ApiTags('Cashboxes')
@ApiBearerAuth()
@Controller('cashboxes')
export class CashboxesController {
  constructor(private readonly cashboxes: CashboxesService) {}

  @Get()
  @Permissions(PERMISSIONS.CASHBOX_MANAGE)
  list(@CurrentTenant() tenant: TenantContext) {
    return this.cashboxes.list(tenant);
  }

  @Post()
  @Permissions(PERMISSIONS.CASHBOX_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateCashboxDto) {
    return this.cashboxes.create(tenant, user.id, dto);
  }

  @Get(':id/transactions')
  @Permissions(PERMISSIONS.CASHBOX_MANAGE)
  transactions(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.cashboxes.transactions(tenant, id);
  }
}
