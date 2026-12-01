import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import type { TenantContext } from '@clinicpro/types';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import { SupportService } from './support.service';
import { CreateSupportMessageDto, CreateSupportTicketDto, UpdateSupportTicketDto } from './dto/support.dto';

@ApiTags('Support Tickets')
@ApiBearerAuth()
@Controller()
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Get('support-tickets')
  listClinic(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
  ) {
    return this.support.listClinicTickets(tenant, { page: Number(page), pageSize: Number(pageSize), status });
  }

  @Post('support-tickets')
  createClinic(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateSupportTicketDto,
  ) {
    return this.support.createClinicTicket(tenant, user.id, dto);
  }

  @Post('support-tickets/:id/messages')
  replyClinic(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: CreateSupportMessageDto,
  ) {
    return this.support.addClinicMessage(tenant, user.id, id, dto);
  }

  @Get('admin/support-tickets')
  @Permissions(PERMISSIONS.SUPPORT_MANAGE)
  listAdmin(@Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('status') status?: string) {
    return this.support.listAdminTickets({ page: Number(page), pageSize: Number(pageSize), status });
  }

  @Patch('admin/support-tickets/:id')
  @Permissions(PERMISSIONS.SUPPORT_MANAGE)
  updateAdmin(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateSupportTicketDto,
  ) {
    return this.support.updateAdminTicket(user.id, id, dto);
  }

  @Post('admin/support-tickets/:id/messages')
  @Permissions(PERMISSIONS.SUPPORT_MANAGE)
  replyAdmin(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: CreateSupportMessageDto,
  ) {
    return this.support.addAdminMessage(user.id, id, dto);
  }
}
