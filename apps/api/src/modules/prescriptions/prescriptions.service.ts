import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { CreatePrescriptionDto } from './dto/prescription.dto';
import { parsePagination, paginate } from '../../common/utils/pagination';

@Injectable()
export class PrescriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async create(tenant: TenantContext, actorId: string, dto: CreatePrescriptionDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    if (dto.doctorId) {
      const doctor = await this.prisma.doctor.findFirst({ where: { id: dto.doctorId, clinicId, deletedAt: null } });
      if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'الطبيب غير موجود.' });
    }
    if (dto.encounterId) {
      const encounter = await this.prisma.encounter.findFirst({ where: { id: dto.encounterId, clinicId } });
      if (!encounter) throw new NotFoundException({ code: 'ENCOUNTER_NOT_FOUND', message: 'الزيارة غير موجودة.' });
    }

    const prescription = await this.prisma.prescription.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        doctorId: dto.doctorId ?? null,
        encounterId: dto.encounterId ?? null,
        status: 'ISSUED',
        issuedAt: new Date(),
        notes: dto.notes ?? null,
        createdById: actorId,
        items: {
          create: dto.items.map((i) => ({
            medicationName: i.medicationName,
            dosage: i.dosage ?? null,
            frequency: i.frequency ?? null,
            duration: i.duration ?? null,
            instructions: i.instructions ?? null,
            quantity: i.quantity ?? 1,
          })),
        },
      },
      include: { items: true, patient: true, doctor: true },
    });
    await this.audit.log({ clinicId, actorId, action: 'prescription.create', entityType: 'Prescription', entityId: prescription.id });
    return prescription;
  }

  async getById(tenant: TenantContext, prescriptionId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const prescription = await this.prisma.prescription.findFirst({
      where: { id: prescriptionId, clinicId },
      include: { items: true, patient: true, doctor: true },
    });
    if (!prescription) throw new NotFoundException({ code: 'PRESCRIPTION_NOT_FOUND', message: 'الوصفة غير موجودة.' });
    return prescription;
  }

  /** Most recent prescriptions in the active clinic (paginated). */
  async list(tenant: TenantContext, query: { page?: number; pageSize?: number }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where = { clinicId };
    const [data, total] = await Promise.all([
      this.prisma.prescription.findMany({
        where,
        include: { items: true, patient: true, doctor: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.prescription.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async listForPatient(tenant: TenantContext, patientId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    return this.prisma.prescription.findMany({
      where: { clinicId, patientId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, doctor: true },
    });
  }
}
