import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { TenantContext } from '@clinicpro/types';

/**
 * Resolves the tenant context for an authenticated user.
 *
 * SECURITY RULES:
 * - clinicId is ALWAYS derived from database memberships, never trusted
 *   from client input. A client-supplied X-Clinic-Id is only a *selection*
 *   among clinics the user already belongs to.
 * - Every tenant query must be scoped with this clinicId.
 */
@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveTenant(userId: string, requestedClinicId?: string): Promise<TenantContext> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        clinicMemberships: {
          where: { status: 'ACTIVE' },
          include: { clinic: true },
        },
        userRoles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
        branchMemberships: true,
      },
    });

    if (!user) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'الحساب غير موجود.' });
    }

    const roles = user.userRoles.map((ur) => ur.role.name);
    const permissions = Array.from(
      new Set(user.userRoles.flatMap((ur) => ur.role.permissions.map((rp) => rp.permission.key))),
    );
    const isPlatformAdmin = roles.includes('super_admin') || permissions.includes('platform:admin');

    // Determine active clinic.
    let clinicId: string | null = null;
    if (requestedClinicId) {
      const member = user.clinicMemberships.find((m) => m.clinicId === requestedClinicId);
      if (!member && !isPlatformAdmin) {
        throw new ForbiddenException({ code: 'TENANT_FORBIDDEN', message: 'لا تملك صلاحية الوصول إلى هذه العيادة.' });
      }
      clinicId = requestedClinicId;
    } else if (user.clinicMemberships.length > 0) {
      clinicId = user.clinicMemberships[0].clinicId;
    }

    // Branch scope: explicit branch roles restrict access; otherwise all clinic branches.
    let branchIds: string[] = [];
    if (clinicId) {
      const scopedBranchIds = user.userRoles
        .filter((ur) => ur.branchId !== null)
        .map((ur) => ur.branchId as string);
      const directBranchIds = user.branchMemberships.map((bm) => bm.branchId);
      const restricted = Array.from(new Set([...scopedBranchIds, ...directBranchIds]));
      if (restricted.length > 0) {
        branchIds = restricted;
      } else {
        const branches = await this.prisma.branch.findMany({
          where: { clinicId, isActive: true, deletedAt: null },
          select: { id: true },
        });
        branchIds = branches.map((b) => b.id);
      }
    }

    return { userId, clinicId, branchIds, roles, permissions, isPlatformAdmin };
  }

  /** Throws unless the tenant may access the given clinic. */
  assertClinic(tenant: TenantContext, clinicId: string): void {
    if (tenant.isPlatformAdmin) return;
    if (!tenant.clinicId || tenant.clinicId !== clinicId) {
      throw new ForbiddenException({ code: 'TENANT_FORBIDDEN', message: 'لا تملك صلاحية الوصول إلى بيانات هذه العيادة.' });
    }
  }

  /** Throws unless the tenant may access the given branch (null = clinic-wide). */
  assertBranch(tenant: TenantContext, branchId: string | null | undefined): void {
    if (tenant.isPlatformAdmin) return;
    if (!branchId) return;
    if (!tenant.branchIds.includes(branchId)) {
      throw new ForbiddenException({ code: 'BRANCH_FORBIDDEN', message: 'لا تملك صلاحية الوصول إلى هذا الفرع.' });
    }
  }

  /** Returns the active clinicId or throws if the user has no clinic context. */
  requireClinic(tenant: TenantContext): string {
    if (!tenant.clinicId) {
      throw new ForbiddenException({ code: 'NO_CLINIC_CONTEXT', message: 'لم يتم تحديد العيادة. أنشئ عيادة أو اطلب من المسؤول ربط حسابك بعيادة.' });
    }
    return tenant.clinicId;
  }
}
