import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('dashboard')
  @Permissions(PERMISSIONS.REPORT_VIEW)
  dashboard(@CurrentTenant() tenant: TenantContext) {
    return this.reports.dashboard(tenant);
  }

  @Get('revenue')
  @Permissions(PERMISSIONS.REPORT_VIEW)
  revenue(@CurrentTenant() tenant: TenantContext, @Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.revenue(tenant, from, to);
  }

  @Get('appointments')
  @Permissions(PERMISSIONS.REPORT_VIEW)
  appointments(@CurrentTenant() tenant: TenantContext) {
    return this.reports.appointmentsReport(tenant);
  }

  @Get('doctors')
  @Permissions(PERMISSIONS.REPORT_VIEW)
  doctors(@CurrentTenant() tenant: TenantContext) {
    return this.reports.doctorsReport(tenant);
  }

  @Get('branches')
  @Permissions(PERMISSIONS.REPORT_VIEW)
  branches(@CurrentTenant() tenant: TenantContext) {
    return this.reports.branchesReport(tenant);
  }
}
