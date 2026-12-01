import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import { TenantService } from '../../common/services/tenant.service';
import type { TenantContext } from '@clinicpro/types';
import { ClinicsService } from './clinics.service';
import { CreateClinicDto, UpdateClinicDto } from './dto/clinic.dto';

@ApiTags('Clinics')
@ApiBearerAuth()
@Controller('clinics')
export class ClinicsController {
  constructor(
    private readonly clinics: ClinicsService,
    private readonly tenantService: TenantService,
  ) {}

  @Get()
  list(@CurrentUser() user: { id: string }) {
    return this.clinics.listForUser(user.id);
  }

  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateClinicDto) {
    return this.clinics.create(user.id, dto);
  }

  @Get(':id')
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    this.tenantService.assertClinic(tenant, id);
    return this.clinics.getById(id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.CLINIC_MANAGE)
  update(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateClinicDto,
  ) {
    this.tenantService.assertClinic(tenant, id);
    return this.clinics.update(id, user.id, dto);
  }

  @Delete(':id')
  @Permissions(PERMISSIONS.CLINIC_MANAGE)
  async remove(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    this.tenantService.assertClinic(tenant, id);
    await this.clinics.softDelete(id, user.id);
    return { message: 'تم حذف العيادة.' };
  }
}
