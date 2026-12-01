import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';

export interface CreatePlanDto {
  name: string;
  nameAr?: string;
  description?: string;
  monthlyPrice: number;
  annualPrice: number;
  maxUsers: number;
  maxBranches: number;
  maxDoctors: number;
  storageMb: number;
  sortOrder?: number;
}

export interface UpdateSubscriptionDto {
  planId?: string;
  status?: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED';
  billingCycle?: 'MONTHLY' | 'ANNUAL';
  currentPeriodEnd?: string;
}

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async listPlans() {
    return this.prisma.plan.findMany({
      where: { isActive: true },
      include: { features: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async createPlan(actorId: string, dto: CreatePlanDto) {
    const plan = await this.prisma.plan.create({
      data: {
        name: dto.name,
        nameAr: dto.nameAr ?? null,
        description: dto.description ?? null,
        monthlyPrice: new Prisma.Decimal(dto.monthlyPrice),
        annualPrice: new Prisma.Decimal(dto.annualPrice),
        maxUsers: dto.maxUsers,
        maxBranches: dto.maxBranches,
        maxDoctors: dto.maxDoctors,
        storageMb: dto.storageMb,
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { features: true },
    });
    await this.audit.log({ actorId, action: 'plan.create', entityType: 'Plan', entityId: plan.id });
    return plan;
  }

  async updatePlan(actorId: string, planId: string, dto: Partial<CreatePlanDto> & { isActive?: boolean }) {
    const existing = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!existing) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'الباقة غير موجودة.' });
    const { monthlyPrice, annualPrice, ...rest } = dto;
    const updated = await this.prisma.plan.update({
      where: { id: planId },
      data: {
        ...rest,
        ...(monthlyPrice !== undefined ? { monthlyPrice: new Prisma.Decimal(monthlyPrice) } : {}),
        ...(annualPrice !== undefined ? { annualPrice: new Prisma.Decimal(annualPrice) } : {}),
      },
      include: { features: true },
    });
    await this.audit.log({ actorId, action: 'plan.update', entityType: 'Plan', entityId: planId });
    return updated;
  }

  async mySubscription(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.subscription.findUnique({
      where: { clinicId },
      include: { plan: { include: { features: true } }, addons: { include: { addon: true } }, invoices: { orderBy: { issuedAt: 'desc' }, take: 20 } },
    });
  }

  async listSubscriptions(query: { page?: number; pageSize?: number; status?: string }) {
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.SubscriptionWhereInput = { ...(query.status ? { status: query.status as never } : {}) };
    const [data, total] = await Promise.all([
      this.prisma.subscription.findMany({ where, include: { clinic: true, plan: true }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.subscription.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async createSubscription(actorId: string, clinicId: string, planId: string) {
    const clinic = await this.prisma.clinic.findFirst({ where: { id: clinicId, deletedAt: null } });
    if (!clinic) throw new NotFoundException({ code: 'CLINIC_NOT_FOUND', message: 'العيادة غير موجودة.' });
    const plan = await this.prisma.plan.findFirst({ where: { id: planId, isActive: true } });
    if (!plan) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'الباقة غير موجودة.' });
    const now = new Date();
    const subscription = await this.prisma.subscription.upsert({
      where: { clinicId },
      create: {
        clinicId,
        planId,
        status: 'ACTIVE',
        billingCycle: 'MONTHLY',
        currentPeriodStart: now,
        currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
      update: { planId, status: 'ACTIVE' },
      include: { clinic: true, plan: true },
    });
    await this.audit.log({ clinicId, actorId, action: 'subscription.create', entityType: 'Subscription', entityId: subscription.id });
    return subscription;
  }

  async updateSubscription(actorId: string, subscriptionId: string, dto: UpdateSubscriptionDto) {
    const existing = await this.prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!existing) throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'الاشتراك غير موجود.' });
    const updated = await this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        ...(dto.planId ? { planId: dto.planId } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.billingCycle ? { billingCycle: dto.billingCycle } : {}),
        ...(dto.currentPeriodEnd ? { currentPeriodEnd: new Date(dto.currentPeriodEnd) } : {}),
      },
      include: { clinic: true, plan: true },
    });
    await this.audit.log({ clinicId: existing.clinicId, actorId, action: 'subscription.update', entityType: 'Subscription', entityId: subscriptionId });
    return updated;
  }

  async createPlatformPayment(actorId: string, dto: { subscriptionId: string; amount: number; method: 'CASH' | 'BANK_TRANSFER' | 'CARD' | 'ONLINE' | 'OTHER'; reference?: string; idempotencyKey?: string }) {
    if (dto.idempotencyKey) {
      const existing = await this.prisma.platformPayment.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
      if (existing) return existing;
    }
    const subscription = await this.prisma.subscription.findUnique({ where: { id: dto.subscriptionId } });
    if (!subscription) throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'الاشتراك غير موجود.' });
    const payment = await this.prisma.platformPayment.create({
      data: {
        subscriptionId: dto.subscriptionId,
        amount: new Prisma.Decimal(dto.amount),
        method: dto.method,
        status: 'COMPLETED',
        reference: dto.reference ?? null,
        idempotencyKey: dto.idempotencyKey ?? null,
        paidAt: new Date(),
      },
    });
    await this.audit.log({ clinicId: subscription.clinicId, actorId, action: 'platform_payment.create', entityType: 'PlatformPayment', entityId: payment.id });
    return payment;
  }

  async listPlatformPayments(query: { page?: number; pageSize?: number }) {
    const { page, pageSize, skip, take } = parsePagination(query);
    const [data, total] = await Promise.all([
      this.prisma.platformPayment.findMany({ include: { subscription: { include: { clinic: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.platformPayment.count(),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async adminAnalytics() {
    const [totalClinics, activeClinics, subscriptionsByStatus, revenue, paymentsCount] = await Promise.all([
      this.prisma.clinic.count({ where: { deletedAt: null } }),
      this.prisma.clinic.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      this.prisma.subscription.groupBy({ by: ['status'], _count: true }),
      this.prisma.platformPayment.aggregate({ where: { status: 'COMPLETED' }, _sum: { amount: true } }),
      this.prisma.platformPayment.count(),
    ]);
    return {
      totalClinics,
      activeClinics,
      subscriptionsByStatus,
      platformRevenue: (revenue._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
      paymentsCount,
    };
  }

  async adminClinics(query: { page?: number; pageSize?: number; search?: string }) {
    const { page, pageSize, skip, take } = parsePagination(query);
    const search = query.search?.trim();
    const where: Prisma.ClinicWhereInput = {
      deletedAt: null,
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.clinic.findMany({ where, include: { subscription: { include: { plan: true } }, _count: { select: { members: true, patients: true } } }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.clinic.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async listAddons() {
    return this.prisma.addon.findMany({
      include: { plan: { select: { id: true, name: true, nameAr: true } }, _count: { select: { subscriptions: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAddon(actorId: string, dto: { name: string; nameAr?: string; description?: string; monthlyPrice: number; planId?: string }) {
    const addon = await this.prisma.addon.create({
      data: {
        name: dto.name.trim(),
        nameAr: dto.nameAr?.trim() ?? null,
        description: dto.description?.trim() ?? null,
        monthlyPrice: new Prisma.Decimal(dto.monthlyPrice),
        planId: dto.planId ?? null,
      },
    });
    await this.audit.log({ actorId, action: 'addon.create', entityType: 'Addon', entityId: addon.id });
    return addon;
  }

  async updateAddon(actorId: string, addonId: string, dto: { name?: string; nameAr?: string; description?: string; monthlyPrice?: number; isActive?: boolean }) {
    const existing = await this.prisma.addon.findUnique({ where: { id: addonId } });
    if (!existing) throw new NotFoundException({ code: 'ADDON_NOT_FOUND', message: 'الإضافة غير موجودة.' });
    const updated = await this.prisma.addon.update({
      where: { id: addonId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.nameAr !== undefined ? { nameAr: dto.nameAr.trim() || null } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() || null } : {}),
        ...(dto.monthlyPrice !== undefined ? { monthlyPrice: new Prisma.Decimal(dto.monthlyPrice) } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
    await this.audit.log({ actorId, action: 'addon.update', entityType: 'Addon', entityId: addonId });
    return updated;
  }

  async attachSubscriptionAddon(actorId: string, subscriptionId: string, addonId: string, quantity = 1) {
    const subscription = await this.prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!subscription) throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'الاشتراك غير موجود.' });
    const addon = await this.prisma.addon.findUnique({ where: { id: addonId } });
    if (!addon) throw new NotFoundException({ code: 'ADDON_NOT_FOUND', message: 'الإضافة غير موجودة.' });
    const linked = await this.prisma.subscriptionAddon.upsert({
      where: { subscriptionId_addonId: { subscriptionId, addonId } },
      create: { subscriptionId, addonId, quantity },
      update: { quantity },
      include: { addon: true },
    });
    await this.audit.log({
      clinicId: subscription.clinicId,
      actorId,
      action: 'subscription_addon.attach',
      entityType: 'SubscriptionAddon',
      entityId: linked.id,
    });
    return linked;
  }
}
