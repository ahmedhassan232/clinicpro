import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { AppointmentsService } from './appointments.service';
import { AddToWaitingListDto, AppointmentStatusDto, ChangeStatusDto, CreateAppointmentDto, UpdateAppointmentDto } from './dto/appointment.dto';

@ApiTags('Appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get('availability')
  @Permissions(PERMISSIONS.APPOINTMENT_VIEW)
  availability(@CurrentTenant() tenant: TenantContext, @Query('doctorId') doctorId: string, @Query('date') date: string) {
    return this.appointments.availability(tenant, doctorId, date);
  }

  @Get('waiting-list')
  @Permissions(PERMISSIONS.APPOINTMENT_VIEW)
  listWaitingList(@CurrentTenant() tenant: TenantContext) {
    return this.appointments.listWaitingList(tenant);
  }

  @Post('waiting-list')
  @Permissions(PERMISSIONS.APPOINTMENT_CREATE)
  addToWaitingList(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: AddToWaitingListDto) {
    return this.appointments.addToWaitingList(tenant, user.id, dto);
  }

  @Get()
  @Permissions(PERMISSIONS.APPOINTMENT_VIEW)
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('doctorId') doctorId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('patientId') patientId?: string,
  ) {
    return this.appointments.list(tenant, { page: Number(page), pageSize: Number(pageSize), doctorId, branchId, status, from, to, patientId });
  }

  @Post()
  @Permissions(PERMISSIONS.APPOINTMENT_CREATE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateAppointmentDto) {
    return this.appointments.create(tenant, user.id, dto);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.APPOINTMENT_VIEW)
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.appointments.getById(tenant, id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.APPOINTMENT_UPDATE)
  update(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateAppointmentDto) {
    return this.appointments.update(tenant, user.id, id, dto);
  }

  @Post(':id/cancel')
  @Permissions(PERMISSIONS.APPOINTMENT_CANCEL)
  cancel(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: ChangeStatusDto) {
    return this.appointments.changeStatus(tenant, user.id, id, { status: AppointmentStatusDto.CANCELLED, notes: dto.notes });
  }

  @Post(':id/check-in')
  @Permissions(PERMISSIONS.APPOINTMENT_UPDATE)
  checkIn(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.appointments.changeStatus(tenant, user.id, id, { status: AppointmentStatusDto.CHECKED_IN });
  }

  @Post(':id/complete')
  @Permissions(PERMISSIONS.APPOINTMENT_UPDATE)
  complete(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.appointments.changeStatus(tenant, user.id, id, { status: AppointmentStatusDto.COMPLETED });
  }

  @Post(':id/status')
  @Permissions(PERMISSIONS.APPOINTMENT_UPDATE)
  changeStatus(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: ChangeStatusDto) {
    return this.appointments.changeStatus(tenant, user.id, id, dto);
  }
}
