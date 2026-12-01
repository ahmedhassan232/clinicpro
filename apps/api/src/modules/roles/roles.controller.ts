import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { RolesService } from './roles.service';

export class CreateRoleDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  nameAr?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray()
  @IsString({ each: true })
  permissionKeys!: string[];
}

export class UpdateRolePermissionsDto {
  @IsArray()
  @IsString({ each: true })
  permissionKeys!: string[];
}

export class AssignRoleDto {
  @IsString()
  userId!: string;

  @IsString()
  roleId!: string;

  @IsOptional()
  @IsString()
  branchId?: string;
}

@ApiTags('Roles & Permissions')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get('permissions')
  @Permissions(PERMISSIONS.ROLE_MANAGE)
  listPermissions() {
    return this.roles.listPermissions();
  }

  @Get()
  @Permissions(PERMISSIONS.ROLE_MANAGE)
  list(@CurrentTenant() tenant: TenantContext) {
    return this.roles.listRoles(tenant);
  }

  @Post()
  @Permissions(PERMISSIONS.ROLE_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateRoleDto) {
    return this.roles.createRole(tenant, user.id, dto);
  }

  @Patch(':id/permissions')
  @Permissions(PERMISSIONS.ROLE_MANAGE)
  updatePermissions(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateRolePermissionsDto,
  ) {
    return this.roles.updateRolePermissions(tenant, user.id, id, dto.permissionKeys);
  }

  @Post('assign')
  @Permissions(PERMISSIONS.ROLE_MANAGE)
  assign(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: AssignRoleDto) {
    return this.roles.assignRole(tenant, user.id, dto);
  }
}
