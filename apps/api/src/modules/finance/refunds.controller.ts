import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { RefundsService } from './refunds.service';
import { CreateRefundDto } from './dto/finance.dto';

@ApiTags('Refunds')
@ApiBearerAuth()
@Controller('refunds')
export class RefundsController {
  constructor(private readonly refunds: RefundsService) {}

  @Get()
  @Permissions(PERMISSIONS.REFUND_CREATE)
  list(@CurrentTenant() tenant: TenantContext) {
    return this.refunds.list(tenant);
  }

  @Post()
  @Permissions(PERMISSIONS.REFUND_CREATE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateRefundDto) {
    return this.refunds.create(tenant, user.id, dto);
  }
}
