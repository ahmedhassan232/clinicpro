import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { LabService } from './lab.service';
import { CreateImagingOrderDto, CreateLabOrderDto, CreateLabResultDto, UpdateImagingOrderDto, UpdateLabOrderDto } from './dto/lab.dto';

@ApiTags('Laboratory & Imaging')
@ApiBearerAuth()
@Controller()
export class LabController {
  constructor(private readonly lab: LabService) {}

  @Post('lab-orders')
  @Permissions(PERMISSIONS.LAB_MANAGE)
  createLabOrder(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateLabOrderDto) {
    return this.lab.createLabOrder(tenant, user.id, dto);
  }

  @Get('lab-orders')
  @Permissions(PERMISSIONS.LAB_MANAGE)
  listLabOrders(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('patientId') patientId?: string,
  ) {
    return this.lab.listLabOrders(tenant, { page: Number(page), pageSize: Number(pageSize), status, patientId });
  }

  @Patch('lab-orders/:id')
  @Permissions(PERMISSIONS.LAB_MANAGE)
  updateLabOrder(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateLabOrderDto) {
    return this.lab.updateLabOrder(tenant, user.id, id, dto);
  }

  @Post('lab-results')
  @Permissions(PERMISSIONS.LAB_MANAGE)
  addLabResult(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateLabResultDto) {
    return this.lab.addLabResult(tenant, user.id, dto);
  }

  @Post('imaging-orders')
  @Permissions(PERMISSIONS.IMAGING_MANAGE)
  createImagingOrder(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateImagingOrderDto) {
    return this.lab.createImagingOrder(tenant, user.id, dto);
  }

  @Get('imaging-orders')
  @Permissions(PERMISSIONS.IMAGING_MANAGE)
  listImagingOrders(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('patientId') patientId?: string,
  ) {
    return this.lab.listImagingOrders(tenant, { page: Number(page), pageSize: Number(pageSize), status, patientId });
  }

  @Patch('imaging-orders/:id')
  @Permissions(PERMISSIONS.IMAGING_MANAGE)
  updateImagingOrder(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateImagingOrderDto) {
    return this.lab.updateImagingOrder(tenant, user.id, id, dto);
  }
}
