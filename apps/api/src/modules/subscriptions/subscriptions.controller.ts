import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentTenant } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Plans & Subscriptions')
@Controller()
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Public()
  @Get('plans')
  listPlans() {
    return this.subscriptions.listPlans();
  }

  @ApiBearerAuth()
  @Get('subscriptions/me')
  mySubscription(@CurrentTenant() tenant: TenantContext) {
    return this.subscriptions.mySubscription(tenant);
  }
}
