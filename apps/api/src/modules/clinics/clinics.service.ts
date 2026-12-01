import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { slugify, randomSuffix } from '../../common/utils/crypto';
import { CreateClinicDto, UpdateClinicDto } from './dto/clinic.dto';

@Injectable()
export class ClinicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Clinics the user belongs to (membership-derived, never client-supplied). */
  async listForUser(userId: string) {
    return this.prisma.clinic.findMany({
      where: { members: { some: { userId, status: 'ACTIVE' } }, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getById(clinicId: string) {
    const clinic = await this.prisma.clinic.findFirst({ where: { id: clinicId, deletedAt: null } });
    if (!clinic) throw new NotFoundException({ code: 'CLINIC_NOT_FOUND', message: 'العيادة غير موجودة.' });
    return clinic;
  }

  /**
   * Creates a clinic + owner membership + default branch + settings +
   * trial subscription in a single transaction.
   */
  async create(userId: string, dto: CreateClinicDto) {
    let slug = slugify(dto.name);
    const taken = await this.prisma.clinic.findUnique({ where: { slug } });
    if (taken) slug = `${slug}-${randomSuffix(4).toLowerCase()}`;

    const plan = dto.planId
      ? await this.prisma.plan.findFirst({ where: { id: dto.planId, isActive: true } })
      : await this.prisma.plan.findFirst({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
    if (!plan) {
      throw new ConflictException({ code: 'NO_PLAN', message: 'لا توجد باقة متاحة. تواصل مع الدعم.' });
    }

    const ownerRole = await this.prisma.role.findFirst({ where: { name: 'clinic_owner', clinicId: null } });
    if (!ownerRole) {
      throw new ConflictException({ code: 'SEED_MISSING', message: 'بيانات النظام غير مهيأة. شغّل seed أولًا.' });
    }

    const now = new Date();
    const clinic = await this.prisma.$transaction(async (tx) => {
      const created = await tx.clinic.create({
        data: {
          name: dto.name,
          nameAr: dto.nameAr ?? null,
          slug,
          email: dto.email ?? null,
          phone: dto.phone ?? null,
          address: dto.address ?? null,
          governorate: dto.governorate ?? null,
          city: dto.city ?? null,
          status: 'TRIAL',
        },
      });
      const member = await tx.clinicMember.create({
        data: { clinicId: created.id, userId, status: 'ACTIVE' },
      });
      await tx.userRole.create({
        data: { userId, roleId: ownerRole.id, clinicMemberId: member.id },
      });
      await tx.branch.create({
        data: {
          clinicId: created.id,
          name: 'الفرع الرئيسي',
          nameAr: 'Main Branch',
          address: dto.address ?? null,
          governorate: dto.governorate ?? null,
          city: dto.city ?? null,
        },
      });
      await tx.clinicSetting.create({ data: { clinicId: created.id } });
      await tx.subscription.create({
        data: {
          clinicId: created.id,
          planId: plan.id,
          status: 'TRIAL',
          billingCycle: 'MONTHLY',
          trialEndsAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
          currentPeriodStart: now,
          currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      return created;
    });

    await this.audit.log({
      clinicId: clinic.id,
      actorId: userId,
      action: 'clinic.create',
      entityType: 'Clinic',
      entityId: clinic.id,
      metadata: { slug: clinic.slug },
    });
    return clinic;
  }

  async update(clinicId: string, actorId: string, dto: UpdateClinicDto) {
    await this.getById(clinicId);
    const updated = await this.prisma.clinic.update({ where: { id: clinicId }, data: dto });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'clinic.update',
      entityType: 'Clinic',
      entityId: clinicId,
      metadata: { fields: Object.keys(dto) },
    });
    return updated;
  }

  async softDelete(clinicId: string, actorId: string) {
    await this.getById(clinicId);
    const updated = await this.prisma.clinic.update({
      where: { id: clinicId },
      data: { deletedAt: new Date(), status: 'CANCELLED' },
    });
    await this.audit.log({ clinicId, actorId, action: 'clinic.delete', entityType: 'Clinic', entityId: clinicId });
    return updated;
  }
}
