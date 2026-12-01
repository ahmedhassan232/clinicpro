import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import type { AppConfig } from '@clinicpro/config';
import { APP_CONFIG } from '../../config/config.module';
import { Inject } from '@nestjs/common';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  phone: true,
  fullName: true,
  avatarUrl: true,
  status: true,
  emailVerifiedAt: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Lists users who are members of the active clinic (tenant-scoped). */
  async list(tenant: TenantContext, query: { page?: number; pageSize?: number; search?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      clinicMemberships: { some: { clinicId, status: 'ACTIVE' } },
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: SAFE_USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }


  /**
   * Adds a staff member to the active clinic.
   * - Creates the user if the email is new, otherwise reuses the existing account
   *   (multi-clinic membership is supported).
   * - Always creates the clinic membership + assigns the requested role.
   * - Enforces the subscription's user limit.
   */
  async create(
    tenant: TenantContext,
    actorId: string,
    dto: { fullName: string; email: string; password?: string; phone?: string; roleName?: string; branchId?: string },
  ) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);

    const subscription = await this.prisma.subscription.findUnique({ where: { clinicId }, include: { plan: true } });
    const memberCount = await this.prisma.clinicMember.count({ where: { clinicId, status: 'ACTIVE' } });
    if (subscription?.plan && memberCount >= subscription.plan.maxUsers) {
      throw new ForbiddenException({
        code: 'PLAN_USER_LIMIT_REACHED',
        message: `وصلت العيادة إلى الحد الأقصى لعدد المستخدمين في الباقة الحالية (${subscription.plan.maxUsers}). يرجى ترقية الباقة.`,
      });
    }

    const roleName = dto.roleName ?? 'receptionist';
    const role = await this.prisma.role.findFirst({ where: { name: roleName, OR: [{ clinicId: null }, { clinicId }] } });
    if (!role) throw new NotFoundException({ code: 'ROLE_NOT_FOUND', message: 'الدور المطلوب غير موجود.' });

    const existingUser = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existingUser) {
      const alreadyMember = await this.prisma.clinicMember.findFirst({ where: { clinicId, userId: existingUser.id } });
      if (alreadyMember) {
        throw new ConflictException({ code: 'ALREADY_MEMBER', message: 'هذا المستخدم عضو في العيادة بالفعل.' });
      }
    } else if (!dto.password) {
      throw new BadRequestException({ code: 'PASSWORD_REQUIRED', message: 'كلمة المرور مطلوبة لإنشاء حساب جديد.' });
    }

    const passwordHash = existingUser ? null : await hash(dto.password!, this.config.BCRYPT_ROUNDS);

    const result = await this.prisma.$transaction(async (tx) => {
      const user =
        existingUser ??
        (await tx.user.create({
          data: {
            email: dto.email,
            phone: dto.phone ?? null,
            fullName: dto.fullName,
            passwordHash: passwordHash!,
            status: 'ACTIVE',
          },
        }));

      const member = await tx.clinicMember.create({
        data: { clinicId, userId: user.id, status: 'ACTIVE' },
      });

      const userRole = await tx.userRole.create({
        data: { userId: user.id, roleId: role.id, clinicMemberId: member.id, branchId: dto.branchId ?? null },
      });

      if (dto.branchId) {
        await tx.branchMember.create({ data: { branchId: dto.branchId, userId: user.id } });
      }

      return { user, member, userRole };
    });

    await this.audit.log({
      clinicId,
      actorId,
      action: 'user.create',
      entityType: 'User',
      entityId: result.user.id,
      metadata: { roleName, branchId: dto.branchId ?? null },
    });

    return {
      id: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      status: result.user.status,
      role: role.name,
      createdAt: result.user.createdAt,
    };
  }

  async getById(tenant: TenantContext, userId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const user = await this.prisma.user.findFirst({
      where: { id: userId, clinicMemberships: { some: { clinicId } } },
      select: SAFE_USER_SELECT,
    });
    if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'المستخدم غير موجود في هذه العيادة.' });
    return user;
  }

  async update(tenant: TenantContext, actorId: string, userId: string, dto: { fullName?: string; status?: 'ACTIVE' | 'SUSPENDED' }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.user.findFirst({
      where: { id: userId, clinicMemberships: { some: { clinicId } } },
    });
    if (!existing) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'المستخدم غير موجود في هذه العيادة.' });
    if (userId === actorId && dto.status === 'SUSPENDED') {
      throw new BadRequestException({ code: 'CANNOT_SUSPEND_SELF', message: 'لا يمكنك إيقاف حسابك بنفسك.' });
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { ...(dto.fullName ? { fullName: dto.fullName } : {}), ...(dto.status ? { status: dto.status } : {}) },
      select: SAFE_USER_SELECT,
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'user.update',
      entityType: 'User',
      entityId: userId,
      metadata: { fields: Object.keys(dto) },
    });
    return updated;
  }
}
