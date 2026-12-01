import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async listPermissions() {
    return this.prisma.permission.findMany({ orderBy: { key: 'asc' } });
  }

  /** System roles + clinic custom roles visible to the tenant. */
  async listRoles(tenant: TenantContext) {
    const clinicId = tenant.clinicId;
    return this.prisma.role.findMany({
      where: { OR: [{ clinicId: null }, ...(clinicId ? [{ clinicId }] : [])] },
      include: { permissions: { include: { permission: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createRole(tenant: TenantContext, actorId: string, dto: { name: string; nameAr?: string; description?: string; permissionKeys: string[] }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.role.findFirst({ where: { clinicId, name: dto.name } });
    if (existing) throw new BadRequestException({ code: 'ROLE_EXISTS', message: 'يوجد دور بنفس الاسم.' });
    const perms = await this.prisma.permission.findMany({ where: { key: { in: dto.permissionKeys } } });
    const role = await this.prisma.role.create({
      data: {
        clinicId,
        name: dto.name,
        nameAr: dto.nameAr ?? null,
        description: dto.description ?? null,
        isSystem: false,
        permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
      },
      include: { permissions: { include: { permission: true } } },
    });
    await this.audit.log({ clinicId, actorId, action: 'role.create', entityType: 'Role', entityId: role.id });
    return role;
  }

  async updateRolePermissions(tenant: TenantContext, actorId: string, roleId: string, permissionKeys: string[]) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const role = await this.prisma.role.findFirst({ where: { id: roleId, clinicId } });
    if (!role) {
      throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'الدور غير موجود أو من أدوار النظام غير القابلة للتعديل.' });
    }
    if (role.isSystem) {
      throw new BadRequestException({ code: 'SYSTEM_ROLE_IMMUTABLE', message: 'لا يمكن تعديل أدوار النظام. أنشئ دورًا مخصصًا.' });
    }
    const perms = await this.prisma.permission.findMany({ where: { key: { in: permissionKeys } } });
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId } }),
      this.prisma.rolePermission.createMany({ data: perms.map((p) => ({ roleId, permissionId: p.id })) }),
    ]);
    await this.audit.log({ clinicId, actorId, action: 'role.update_permissions', entityType: 'Role', entityId: roleId });
    return this.prisma.role.findUniqueOrThrow({
      where: { id: roleId },
      include: { permissions: { include: { permission: true } } },
    });
  }

  /** Assigns a role to a clinic member (optionally scoped to one branch). */
  async assignRole(tenant: TenantContext, actorId: string, dto: { userId: string; roleId: string; branchId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const member = await this.prisma.clinicMember.findFirst({ where: { clinicId, userId: dto.userId } });
    if (!member) throw new NotFoundException({ code: 'MEMBER_NOT_FOUND', message: 'المستخدم ليس عضوًا في هذه العيادة.' });
    const role = await this.prisma.role.findFirst({
      where: { id: dto.roleId, OR: [{ clinicId: null }, { clinicId }] },
    });
    if (!role) throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'الدور غير موجود.' });
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);

    const existingAssignment = await this.prisma.userRole.findFirst({
      where: { userId: dto.userId, roleId: dto.roleId, clinicMemberId: member.id, branchId: dto.branchId ?? null },
    });
    const userRole =
      existingAssignment ??
      (await this.prisma.userRole.create({
        data: { userId: dto.userId, roleId: dto.roleId, clinicMemberId: member.id, branchId: dto.branchId ?? null },
      }));
    await this.audit.log({
      clinicId,
      actorId,
      action: 'role.assign',
      entityType: 'UserRole',
      entityId: userRole.id,
      metadata: { userId: dto.userId, roleId: dto.roleId, branchId: dto.branchId ?? null },
    });
    return userRole;
  }
}
