import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import type { TenantContext } from '@clinicpro/types';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import { InsuranceService } from './insurance.service';
import {
  CreateInsuranceClaimDto,
  CreateInsuranceCompanyDto,
  CreateInsurancePlanDto,
  CreatePatientInsuranceDto,
  UpdateInsuranceClaimDto,
  UpdateInsuranceCompanyDto,
} from './dto/insurance.dto';

@ApiTags('Insurance')
@ApiBearerAuth()
@Controller('insurance')
export class InsuranceController {
  constructor(private readonly insurance: InsuranceService) {}

  @Get('companies')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  listCompanies(@CurrentTenant() tenant: TenantContext) {
    return this.insurance.listCompanies(tenant);
  }

  @Post('companies')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  createCompany(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateInsuranceCompanyDto,
  ) {
    return this.insurance.createCompany(tenant, user.id, dto);
  }

  @Patch('companies/:id')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  updateCompany(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateInsuranceCompanyDto,
  ) {
    return this.insurance.updateCompany(tenant, user.id, id, dto);
  }

  @Post('plans')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  createPlan(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateInsurancePlanDto,
  ) {
    return this.insurance.createPlan(tenant, user.id, dto);
  }

  @Get('policies')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  listPolicies(@CurrentTenant() tenant: TenantContext, @Query('patientId') patientId?: string) {
    return this.insurance.listPolicies(tenant, patientId);
  }

  @Post('policies')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  assignPolicy(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreatePatientInsuranceDto,
  ) {
    return this.insurance.assignPolicy(tenant, user.id, dto);
  }

  @Get('claims')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  listClaims(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('companyId') companyId?: string,
  ) {
    return this.insurance.listClaims(tenant, {
      page: Number(page),
      pageSize: Number(pageSize),
      status,
      companyId,
    });
  }

  @Post('claims')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  createClaim(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateInsuranceClaimDto,
  ) {
    return this.insurance.createClaim(tenant, user.id, dto);
  }

  @Patch('claims/:id')
  @Permissions(PERMISSIONS.INSURANCE_MANAGE)
  updateClaim(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateInsuranceClaimDto,
  ) {
    return this.insurance.updateClaim(tenant, user.id, id, dto);
  }
}
