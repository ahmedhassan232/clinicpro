import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { parsePagination, paginate } from '../../common/utils/pagination';
import { CreateImagingOrderDto, CreateLabOrderDto, CreateLabResultDto, UpdateImagingOrderDto, UpdateLabOrderDto } from './dto/lab.dto';

@Injectable()
export class LabService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async createLabOrder(tenant: TenantContext, actorId: string, dto: CreateLabOrderDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    const order = await this.prisma.labOrder.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        encounterId: dto.encounterId ?? null,
        status: 'PENDING',
        notes: dto.notes ?? null,
        orderedById: actorId,
        items: {
          create: dto.items.map((i) => ({
            testName: i.testName,
            testCode: i.testCode ?? null,
            price: i.price !== undefined ? new Prisma.Decimal(i.price) : null,
          })),
        },
      },
      include: { items: true, patient: true },
    });
    await this.audit.log({ clinicId, actorId, action: 'lab_order.create', entityType: 'LabOrder', entityId: order.id });
    return order;
  }

  async listLabOrders(tenant: TenantContext, query: { page?: number; pageSize?: number; status?: string; patientId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.LabOrderWhereInput = {
      clinicId,
      ...(query.status ? { status: query.status as OrderStatus } : {}),
      ...(query.patientId ? { patientId: query.patientId } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.labOrder.findMany({ where, include: { items: true, results: true, patient: true }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.labOrder.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async updateLabOrder(tenant: TenantContext, actorId: string, orderId: string, dto: UpdateLabOrderDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const order = await this.prisma.labOrder.findFirst({ where: { id: orderId, clinicId } });
    if (!order) throw new NotFoundException({ code: 'LAB_ORDER_NOT_FOUND', message: 'طلب التحليل غير موجود.' });
    const updated = await this.prisma.labOrder.update({
      where: { id: orderId },
      data: { status: dto.status },
      include: { items: true, results: true },
    });
    await this.audit.log({ clinicId, actorId, action: 'lab_order.update', entityType: 'LabOrder', entityId: orderId, metadata: { status: dto.status } });
    return updated;
  }

  async addLabResult(tenant: TenantContext, actorId: string, dto: CreateLabResultDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const order = await this.prisma.labOrder.findFirst({ where: { id: dto.orderId, clinicId } });
    if (!order) throw new NotFoundException({ code: 'LAB_ORDER_NOT_FOUND', message: 'طلب التحليل غير موجود.' });
    const result = await this.prisma.labResult.create({
      data: {
        orderId: dto.orderId,
        testName: dto.testName,
        value: dto.value ?? null,
        unit: dto.unit ?? null,
        referenceRange: dto.referenceRange ?? null,
        isAbnormal: dto.isAbnormal ?? false,
        fileUrl: dto.fileUrl ?? null,
        reportedById: actorId,
        reportedAt: new Date(),
      },
    });
    await this.audit.log({ clinicId, actorId, action: 'lab_result.create', entityType: 'LabResult', entityId: result.id });
    return result;
  }

  async createImagingOrder(tenant: TenantContext, actorId: string, dto: CreateImagingOrderDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    const order = await this.prisma.imagingOrder.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        encounterId: dto.encounterId ?? null,
        modality: dto.modality,
        bodyPart: dto.bodyPart ?? null,
        status: 'PENDING',
        orderedById: actorId,
      },
      include: { patient: true },
    });
    await this.audit.log({ clinicId, actorId, action: 'imaging_order.create', entityType: 'ImagingOrder', entityId: order.id });
    return order;
  }

  async listImagingOrders(tenant: TenantContext, query: { page?: number; pageSize?: number; status?: string; patientId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.ImagingOrderWhereInput = {
      clinicId,
      ...(query.status ? { status: query.status as OrderStatus } : {}),
      ...(query.patientId ? { patientId: query.patientId } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.imagingOrder.findMany({ where, include: { patient: true }, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.imagingOrder.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async updateImagingOrder(tenant: TenantContext, actorId: string, orderId: string, dto: UpdateImagingOrderDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const order = await this.prisma.imagingOrder.findFirst({ where: { id: orderId, clinicId } });
    if (!order) throw new NotFoundException({ code: 'IMAGING_ORDER_NOT_FOUND', message: 'طلب الأشعة غير موجود.' });
    const updated = await this.prisma.imagingOrder.update({
      where: { id: orderId },
      data: { status: dto.status, ...(dto.report ? { report: dto.report } : {}), ...(dto.fileUrl ? { fileUrl: dto.fileUrl } : {}) },
    });
    await this.audit.log({ clinicId, actorId, action: 'imaging_order.update', entityType: 'ImagingOrder', entityId: orderId });
    return updated;
  }
}
