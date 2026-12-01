import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { DoctorsService } from './doctors.service';
import { CreateDoctorDto, CreateLeaveDto, CreateScheduleDto, CreateSpecialtyDto, UpdateDoctorDto } from './dto/doctor.dto';

@ApiTags('Doctors')
@ApiBearerAuth()
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctors: DoctorsService) {}

  @Get()
  @Permissions(PERMISSIONS.DOCTOR_VIEW)
  list(@CurrentTenant() tenant: TenantContext, @Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('search') search?: string) {
    return this.doctors.list(tenant, { page: Number(page), pageSize: Number(pageSize), search });
  }

  @Get('specialties')
  @Permissions(PERMISSIONS.DOCTOR_VIEW)
  listSpecialties(@CurrentTenant() tenant: TenantContext) {
    return this.doctors.listSpecialties(tenant);
  }

  @Post('specialties')
  @Permissions(PERMISSIONS.DOCTOR_MANAGE)
  createSpecialty(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateSpecialtyDto) {
    return this.doctors.createSpecialty(tenant, user.id, dto);
  }

  @Post()
  @Permissions(PERMISSIONS.DOCTOR_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateDoctorDto) {
    return this.doctors.create(tenant, user.id, dto);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.DOCTOR_VIEW)
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.doctors.getById(tenant, id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.DOCTOR_MANAGE)
  update(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateDoctorDto) {
    return this.doctors.update(tenant, user.id, id, dto);
  }

  @Get(':id/schedule')
  @Permissions(PERMISSIONS.DOCTOR_VIEW)
  getSchedule(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.doctors.getSchedule(tenant, id);
  }

  @Post(':id/schedule')
  @Permissions(PERMISSIONS.DOCTOR_MANAGE)
  addSchedule(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: CreateScheduleDto) {
    return this.doctors.addSchedule(tenant, user.id, id, dto);
  }

  @Post(':id/leaves')
  @Permissions(PERMISSIONS.DOCTOR_MANAGE)
  addLeave(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: CreateLeaveDto) {
    return this.doctors.addLeave(tenant, user.id, id, dto);
  }
}
