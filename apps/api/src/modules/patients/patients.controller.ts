import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { PatientsService } from './patients.service';
import { CreatePatientDto, UpdatePatientDto } from './dto/patient.dto';

@ApiTags('Patients')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @Get()
  @Permissions(PERMISSIONS.PATIENT_VIEW)
  list(@CurrentTenant() tenant: TenantContext, @Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('search') search?: string) {
    return this.patients.list(tenant, { page: Number(page), pageSize: Number(pageSize), search });
  }

  @Post()
  @Permissions(PERMISSIONS.PATIENT_CREATE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreatePatientDto) {
    return this.patients.create(tenant, user.id, dto);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.PATIENT_VIEW)
  getById(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.patients.getById(tenant, user.id, id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.PATIENT_UPDATE)
  update(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdatePatientDto) {
    return this.patients.update(tenant, user.id, id, dto);
  }

  @Delete(':id')
  @Permissions(PERMISSIONS.PATIENT_DELETE)
  remove(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.patients.softDelete(tenant, user.id, id);
  }

  @Get(':id/medical-records')
  @Permissions(PERMISSIONS.MEDICAL_VIEW)
  getMedicalRecords(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.patients.getMedicalRecords(tenant, user.id, id);
  }
}
