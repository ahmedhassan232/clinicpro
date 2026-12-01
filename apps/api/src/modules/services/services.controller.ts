import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { ServicesService } from './services.service';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';

@ApiTags('Medical Services')
@ApiBearerAuth()
@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @Permissions(PERMISSIONS.SERVICE_MANAGE)
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.services.list(tenant, { page: Number(page), pageSize: Number(pageSize), search, activeOnly: activeOnly === 'true' });
  }

  @Post()
  @Permissions(PERMISSIONS.SERVICE_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateServiceDto) {
    return this.services.create(tenant, user.id, dto);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.SERVICE_MANAGE)
  update(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: UpdateServiceDto) {
    return this.services.update(tenant, user.id, id, dto);
  }

  @Delete(':id')
  @Permissions(PERMISSIONS.SERVICE_MANAGE)
  remove(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.services.softDelete(tenant, user.id, id);
  }
}
