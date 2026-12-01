import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SubscriptionsService, CreatePlanDto, UpdateSubscriptionDto } from './subscriptions.service';

export class CreatePlanBody implements CreatePlanDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  nameAr?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(0)
  monthlyPrice!: number;

  @IsNumber()
  @Min(0)
  annualPrice!: number;

  @IsNumber()
  maxUsers!: number;

  @IsNumber()
  maxBranches!: number;

  @IsNumber()
  maxDoctors!: number;

  @IsNumber()
  storageMb!: number;

  @IsOptional()
  @IsNumber()
  sortOrder?: number;
}

export class CreateSubscriptionBody {
  @IsString()
  clinicId!: string;

  @IsString()
  planId!: string;
}

export class CreatePlatformPaymentBody {
  @IsString()
  subscriptionId!: string;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsEnum(['CASH', 'BANK_TRANSFER', 'CARD', 'ONLINE', 'OTHER'])
  method!: 'CASH' | 'BANK_TRANSFER' | 'CARD' | 'ONLINE' | 'OTHER';

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}

export class CreateAddonBody {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  nameAr?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(0)
  monthlyPrice!: number;

  @IsOptional()
  @IsString()
  planId?: string;
}

export class UpdateAddonBody {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  nameAr?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlyPrice?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class AttachAddonBody {
  @IsString()
  addonId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;
}

@ApiTags('Super Admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('analytics')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  analytics() {
    return this.subscriptions.adminAnalytics();
  }

  @Get('clinics')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  clinics(@Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('search') search?: string) {
    return this.subscriptions.adminClinics({ page: Number(page), pageSize: Number(pageSize), search });
  }

  @Get('subscriptions')
  @Permissions(PERMISSIONS.SUBSCRIPTION_MANAGE)
  listSubscriptions(@Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('status') status?: string) {
    return this.subscriptions.listSubscriptions({ page: Number(page), pageSize: Number(pageSize), status });
  }

  @Post('subscriptions')
  @Permissions(PERMISSIONS.SUBSCRIPTION_MANAGE)
  createSubscription(@CurrentUser() user: { id: string }, @Body() dto: CreateSubscriptionBody) {
    return this.subscriptions.createSubscription(user.id, dto.clinicId, dto.planId);
  }

  @Patch('subscriptions/:id')
  @Permissions(PERMISSIONS.SUBSCRIPTION_MANAGE)
  updateSubscription(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateSubscriptionDto) {
    return this.subscriptions.updateSubscription(user.id, id, dto);
  }

  @Get('payments')
  @Permissions(PERMISSIONS.SUBSCRIPTION_MANAGE)
  payments(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.subscriptions.listPlatformPayments({ page: Number(page), pageSize: Number(pageSize) });
  }

  @Post('payments')
  @Permissions(PERMISSIONS.SUBSCRIPTION_MANAGE)
  createPayment(@CurrentUser() user: { id: string }, @Body() dto: CreatePlatformPaymentBody) {
    return this.subscriptions.createPlatformPayment(user.id, dto);
  }

  @Post('plans')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  createPlan(@CurrentUser() user: { id: string }, @Body() dto: CreatePlanBody) {
    return this.subscriptions.createPlan(user.id, dto);
  }

  @Patch('plans/:id')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  updatePlan(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: Partial<CreatePlanBody>) {
    return this.subscriptions.updatePlan(user.id, id, dto);
  }

  @Get('addons')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  listAddons() {
    return this.subscriptions.listAddons();
  }

  @Post('addons')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  createAddon(@CurrentUser() user: { id: string }, @Body() dto: CreateAddonBody) {
    return this.subscriptions.createAddon(user.id, dto);
  }

  @Patch('addons/:id')
  @Permissions(PERMISSIONS.PLATFORM_ADMIN)
  updateAddon(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateAddonBody) {
    return this.subscriptions.updateAddon(user.id, id, dto);
  }

  @Post('subscriptions/:id/addons')
  @Permissions(PERMISSIONS.SUBSCRIPTION_MANAGE)
  attachAddon(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: AttachAddonBody) {
    return this.subscriptions.attachSubscriptionAddon(user.id, id, dto.addonId, dto.quantity ?? 1);
  }
}
