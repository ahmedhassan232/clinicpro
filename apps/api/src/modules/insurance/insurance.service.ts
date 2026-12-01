import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { TenantContext } from '@clinicpro/types';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import { paginate, parsePagination } from '../../common/utils/pagination';
import {
  CreateInsuranceClaimDto,
  CreateInsuranceCompanyDto,
  CreateInsurancePlanDto,
  CreatePatientInsuranceDto,
  UpdateInsuranceClaimDto,
  UpdateInsuranceCompanyDto,
} from './dto/insurance.dto';

@Injectable()
export class InsuranceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async listCompanies(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.insuranceCompany.findMany({
      where: { clinicId },
      include: {
        plans: { orderBy: { createdAt: 'asc' } },
        _count: { select: { claims: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCompany(tenant: TenantContext, actorId: string, dto: CreateInsuranceCompanyDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const company = await this.prisma.insuranceCompany.create({
      data: {
        clinicId,
        name: dto.name.trim(),
        nameAr: dto.nameAr?.trim() ?? null,
        contactPerson: dto.contactPerson?.trim() ?? null,
        phone: dto.phone?.trim() ?? null,
        email: dto.email?.trim() ?? null,
      },
      include: { plans: true },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'insurance_company.create',
      entityType: 'InsuranceCompany',
      entityId: company.id,
    });
    return company;
  }

  async updateCompany(tenant: TenantContext, actorId: string, id: string, dto: UpdateInsuranceCompanyDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.insuranceCompany.findFirst({ where: { id, clinicId } });
    if (!existing) {
      throw new NotFoundException({ code: 'INSURANCE_COMPANY_NOT_FOUND', message: 'شركة التأمين غير موجودة.' });
    }
    const updated = await this.prisma.insuranceCompany.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.nameAr !== undefined ? { nameAr: dto.nameAr.trim() || null } : {}),
        ...(dto.contactPerson !== undefined ? { contactPerson: dto.contactPerson.trim() || null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email.trim() || null } : {}),
      },
      include: { plans: true },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'insurance_company.update',
      entityType: 'InsuranceCompany',
      entityId: id,
    });
    return updated;
  }

  async createPlan(tenant: TenantContext, actorId: string, dto: CreateInsurancePlanDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const company = await this.prisma.insuranceCompany.findFirst({ where: { id: dto.companyId, clinicId } });
    if (!company) {
      throw new NotFoundException({ code: 'INSURANCE_COMPANY_NOT_FOUND', message: 'شركة التأمين غير موجودة.' });
    }
    const plan = await this.prisma.insurancePlan.create({
      data: {
        clinicId,
        companyId: dto.companyId,
        name: dto.name.trim(),
        coveragePercent: new Prisma.Decimal(dto.coveragePercent),
      },
      include: { company: true },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'insurance_plan.create',
      entityType: 'InsurancePlan',
      entityId: plan.id,
    });
    return plan;
  }

  async listPolicies(tenant: TenantContext, patientId?: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.patientInsurance.findMany({
      where: { clinicId, ...(patientId ? { patientId } : {}) },
      include: {
        patient: { select: { id: true, fullName: true, mrn: true } },
        plan: { include: { company: { select: { id: true, name: true, nameAr: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async assignPolicy(tenant: TenantContext, actorId: string, dto: CreatePatientInsuranceDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) {
      throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    }
    if (dto.planId) {
      const plan = await this.prisma.insurancePlan.findFirst({ where: { id: dto.planId, clinicId } });
      if (!plan) {
        throw new NotFoundException({ code: 'INSURANCE_PLAN_NOT_FOUND', message: 'خطة التأمين غير موجودة.' });
      }
    }
    const policy = await this.prisma.patientInsurance.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        planId: dto.planId ?? null,
        membershipNumber: dto.membershipNumber.trim(),
        coverageStart: dto.coverageStart ? new Date(dto.coverageStart) : null,
        coverageEnd: dto.coverageEnd ? new Date(dto.coverageEnd) : null,
      },
      include: {
        patient: { select: { id: true, fullName: true, mrn: true } },
        plan: { include: { company: true } },
      },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'patient_insurance.create',
      entityType: 'PatientInsurance',
      entityId: policy.id,
      metadata: { patientId: dto.patientId },
    });
    return policy;
  }

  async listClaims(tenant: TenantContext, query: { page?: number; pageSize?: number; status?: string; companyId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.InsuranceClaimWhereInput = {
      clinicId,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.insuranceClaim.findMany({
        where,
        include: { company: { select: { id: true, name: true, nameAr: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.insuranceClaim.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async createClaim(tenant: TenantContext, actorId: string, dto: CreateInsuranceClaimDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const company = await this.prisma.insuranceCompany.findFirst({ where: { id: dto.companyId, clinicId } });
    if (!company) {
      throw new NotFoundException({ code: 'INSURANCE_COMPANY_NOT_FOUND', message: 'شركة التأمين غير موجودة.' });
    }
    if (dto.patientId) {
      const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
      if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    }
    if (dto.invoiceId) {
      const invoice = await this.prisma.invoice.findFirst({ where: { id: dto.invoiceId, clinicId } });
      if (!invoice) throw new NotFoundException({ code: 'INVOICE_NOT_FOUND', message: 'الفاتورة غير موجودة.' });
    }
    const claim = await this.prisma.insuranceClaim.create({
      data: {
        clinicId,
        companyId: dto.companyId,
        patientId: dto.patientId ?? null,
        invoiceId: dto.invoiceId ?? null,
        amount: new Prisma.Decimal(dto.amount),
        status: 'DRAFT',
        notes: dto.notes?.trim() ?? null,
        createdById: actorId,
      },
      include: { company: { select: { id: true, name: true, nameAr: true } } },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'insurance_claim.create',
      entityType: 'InsuranceClaim',
      entityId: claim.id,
      metadata: { amount: claim.amount.toFixed(2) },
    });
    return claim;
  }

  async updateClaim(tenant: TenantContext, actorId: string, id: string, dto: UpdateInsuranceClaimDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.insuranceClaim.findFirst({ where: { id, clinicId } });
    if (!existing) {
      throw new NotFoundException({ code: 'INSURANCE_CLAIM_NOT_FOUND', message: 'المطالبة غير موجودة.' });
    }
    const updated = await this.prisma.insuranceClaim.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
      },
      include: { company: { select: { id: true, name: true, nameAr: true } } },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'insurance_claim.update',
      entityType: 'InsuranceClaim',
      entityId: id,
      metadata: { from: existing.status, to: dto.status },
    });
    return updated;
  }
}
