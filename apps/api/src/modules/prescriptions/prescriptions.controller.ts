import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { PrescriptionsService } from './prescriptions.service';
import { CreatePrescriptionDto } from './dto/prescription.dto';

@ApiTags('Prescriptions')
@ApiBearerAuth()
@Controller('prescriptions')
export class PrescriptionsController {
  constructor(private readonly prescriptions: PrescriptionsService) {}

  @Post()
  @Permissions(PERMISSIONS.PRESCRIPTION_CREATE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreatePrescriptionDto) {
    return this.prescriptions.create(tenant, user.id, dto);
  }

  @Get()
  @Permissions(PERMISSIONS.MEDICAL_VIEW)
  list(@CurrentTenant() tenant: TenantContext, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.prescriptions.list(tenant, { page: Number(page), pageSize: Number(pageSize) });
  }

  @Get(':id')
  @Permissions(PERMISSIONS.MEDICAL_VIEW)
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.prescriptions.getById(tenant, id);
  }
}
