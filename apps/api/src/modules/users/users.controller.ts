import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { EGYPT_PHONE_REGEX } from '@clinicpro/shared';
import { PERMISSIONS } from '@clinicpro/shared';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import type { TenantContext } from '@clinicpro/types';
import { UsersService } from './users.service';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status?: 'ACTIVE' | 'SUSPENDED';
}

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(72)
  password?: string;

  @IsOptional()
  @Matches(EGYPT_PHONE_REGEX, { message: 'رقم الهاتف المصري غير صحيح.' })
  phone?: string;

  @IsOptional()
  @IsString()
  roleName?: string;

  @IsOptional()
  @IsString()
  branchId?: string;
}

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Permissions(PERMISSIONS.USER_MANAGE)
  list(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string,
  ) {
    return this.users.list(tenant, { page: Number(page), pageSize: Number(pageSize), search });
  }

  @Post()
  @Permissions(PERMISSIONS.USER_MANAGE)
  create(@CurrentTenant() tenant: TenantContext, @CurrentUser() user: { id: string }, @Body() dto: CreateUserDto) {
    return this.users.create(tenant, user.id, dto);
  }

  @Get(':id')
  @Permissions(PERMISSIONS.USER_MANAGE)
  getById(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    return this.users.getById(tenant, id);
  }

  @Patch(':id')
  @Permissions(PERMISSIONS.USER_MANAGE)
  update(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.update(tenant, user.id, id, dto);
  }
}
