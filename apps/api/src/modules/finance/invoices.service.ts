import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { round2, toDecimal } from '../../common/utils/money';
import { CreateInvoiceDto } from './dto/finance.dto';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { page?: number; pageSize?: number; status?: string; patientId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.InvoiceWhereInput = {
      clinicId,
      // Branch scope: restricted users see their branches plus clinic-level (branch-less) records.
      ...(tenant.branchIds.length
        ? { OR: [{ branchId: { in: tenant.branchIds } }, { branchId: null }] }
        : {}),
      ...(query.status ? { status: query.status as InvoiceStatus } : {}),
      ...(query.patientId ? { patientId: query.patientId } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.invoice.findMany({ where, include: { items: true, patient: true }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.invoice.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async getById(tenant: TenantContext, invoiceId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, clinicId },
      include: { items: true, patient: true, payments: { orderBy: { createdAt: 'asc' } }, refunds: true },
    });
    if (!invoice) throw new NotFoundException({ code: 'INVOICE_NOT_FOUND', message: 'الفاتورة غير موجودة.' });
    this.tenantService.assertBranch(tenant, invoice.branchId);
    return invoice;
  }

  async create(tenant: TenantContext, actorId: string, dto: CreateInvoiceDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);
    if (dto.patientId) {
      const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
      if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    }
    if (dto.appointmentId) {
      const appt = await this.prisma.appointment.findFirst({ where: { id: dto.appointmentId, clinicId } });
      if (!appt) throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'الموعد غير موجود.' });
    }
    for (const item of dto.items) {
      if (item.serviceId) {
        const service = await this.prisma.medicalService.findFirst({ where: { id: item.serviceId, clinicId, deletedAt: null } });
        if (!service) throw new NotFoundException({ code: 'SERVICE_NOT_FOUND', message: 'خدمة غير موجودة في الفاتورة.' });
      }
    }

    const settings = await this.prisma.clinicSetting.findUnique({ where: { clinicId } });
    const taxRate = toDecimal(dto.taxRate ?? settings?.taxRate ?? 0);
    const discount = toDecimal(dto.discount ?? 0);

    let subtotal = new Prisma.Decimal(0);
    const lineItems = dto.items.map((item) => {
      const quantity = item.quantity ?? 1;
      const unitPrice = toDecimal(item.unitPrice);
      const lineTotal = round2(unitPrice.mul(quantity));
      subtotal = subtotal.add(lineTotal);
      return { serviceId: item.serviceId ?? null, description: item.description, quantity, unitPrice, lineTotal };
    });
    if (discount.gt(subtotal)) {
      throw new BadRequestException({ code: 'DISCOUNT_TOO_HIGH', message: 'الخصم لا يمكن أن يتجاوز إجمالي الفاتورة.' });
    }
    const taxable = subtotal.sub(discount);
    const tax = round2(taxable.mul(taxRate).div(100));
    const total = round2(taxable.add(tax));

    const prefix = settings?.invoicePrefix ?? 'INV';
    const year = new Date().getFullYear();

    // Number generation with unique-constraint retry (concurrent-safe).
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const count = await this.prisma.invoice.count({ where: { clinicId } });
      const number = `${prefix}-${year}-${String(count + 1).padStart(6, '0')}`;
      try {
        const invoice = await this.prisma.$transaction(async (tx) => {
          const created = await tx.invoice.create({
            data: {
              clinicId,
              branchId: dto.branchId ?? null,
              patientId: dto.patientId ?? null,
              appointmentId: dto.appointmentId ?? null,
              number,
              status: 'ISSUED',
              subtotal: round2(subtotal),
              discount: round2(discount),
              tax,
              taxRate,
              total,
              paidAmount: new Prisma.Decimal(0),
              balance: total,
              currency: 'EGP',
              notes: dto.notes ?? null,
              issuedAt: new Date(),
              createdById: actorId,
              items: { create: lineItems },
            },
            include: { items: true },
          });
          return created;
        });
        await this.audit.log({ clinicId, actorId, action: 'invoice.create', entityType: 'Invoice', entityId: invoice.id, metadata: { number, total: total.toFixed(2) } });
        return invoice;
      } catch (err) {
        if ((err as { code?: string }).code === 'P2002' && attempt < 2) continue;
        throw err;
      }
    }
    throw new ConflictException({ code: 'INVOICE_NUMBER_CONFLICT', message: 'تعذر إنشاء رقم فاتورة فريد. حاول مرة أخرى.' });
  }

  async cancel(tenant: TenantContext, actorId: string, invoiceId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const invoice = await this.getById(tenant, invoiceId);
    if (invoice.status === 'CANCELLED') {
      throw new BadRequestException({ code: 'ALREADY_CANCELLED', message: 'الفاتورة ملغاة بالفعل.' });
    }
    if (invoice.paidAmount.gt(0)) {
      throw new BadRequestException({ code: 'CANNOT_CANCEL_PAID', message: 'لا يمكن إلغاء فاتورة مدفوعة. استخدم الاسترداد بدلًا من ذلك.' });
    }
    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
      include: { items: true },
    });
    await this.audit.log({ clinicId, actorId, action: 'invoice.cancel', entityType: 'Invoice', entityId: invoiceId });
    return updated;
  }

  async statement(tenant: TenantContext, patientId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    const invoices = await this.prisma.invoice.findMany({
      where: { clinicId, patientId },
      include: { items: true, payments: true },
      orderBy: { createdAt: 'desc' },
    });
    const totalBilled = invoices.reduce((s, i) => s.add(i.total), new Prisma.Decimal(0));
    const totalPaid = invoices.reduce((s, i) => s.add(i.paidAmount), new Prisma.Decimal(0));
    return {
      patient,
      invoices,
      summary: {
        totalBilled: totalBilled.toFixed(2),
        totalPaid: totalPaid.toFixed(2),
        outstanding: totalBilled.sub(totalPaid).toFixed(2),
      },
    };
  }
}
