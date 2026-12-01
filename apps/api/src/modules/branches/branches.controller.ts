import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { BranchesService } from './branches.service';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';

@ApiTags('Branches')
@ApiBearerAuth()
@Controller('branches')
export class BranchesController {
  constructor(private readonly branches: BranchesService) {}

  @Get()
  list(@CurrentTenant() tenant: TenantContext) {
    return this.branches.list(tenant);
  }

  @Post()
  @Permissions(PERMISSIONS.BRANCH_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateBranchDto) {
    return this.branches.create(tenant, user.id, dto);
  }

  @Get(':id')
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.branches.getById(tenant, id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.BRANCH_MANAGE)
  update(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.branches.update(tenant, user.id, id, dto);
  }

  @Delete(':id')
  @Permissions(PERMISSIONS.BRANCH_MANAGE)
  remove(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.branches.softDelete(tenant, user.id, id);
  }
}
