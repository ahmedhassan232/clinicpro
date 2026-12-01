import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import type { TenantContext } from '@clinicpro/types';
import { AddDiagnosisDto, AddNoteDto, AddVitalsDto, CreateEncounterDto, UpdateEncounterDto } from './dto/encounter.dto';

const ENCOUNTER_INCLUDE = {
  patient: true,
  doctor: true,
  clinicalNotes: { orderBy: { createdAt: 'desc' as const } },
  vitalSigns: { orderBy: { recordedAt: 'desc' as const } },
  diagnoses: { include: { diagnosis: true } },
  prescriptions: { include: { items: true } },
  labOrders: { include: { items: true, results: true } },
  imagingOrders: true,
  attachments: true,
} as const;

@Injectable()
export class EncountersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async create(tenant: TenantContext, actorId: string, dto: CreateEncounterDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const patient = await this.prisma.patient.findFirst({ where: { id: dto.patientId, clinicId, deletedAt: null } });
    if (!patient) throw new NotFoundException({ code: 'PATIENT_NOT_FOUND', message: 'المريض غير موجود.' });
    if (dto.doctorId) {
      const doctor = await this.prisma.doctor.findFirst({ where: { id: dto.doctorId, clinicId, deletedAt: null } });
      if (!doctor) throw new NotFoundException({ code: 'DOCTOR_NOT_FOUND', message: 'الطبيب غير موجود.' });
    }
    if (dto.appointmentId) {
      const appt = await this.prisma.appointment.findFirst({ where: { id: dto.appointmentId, clinicId } });
      if (!appt) throw new NotFoundException({ code: 'APPOINTMENT_NOT_FOUND', message: 'الموعد غير موجود.' });
    }
    if (dto.branchId) this.tenantService.assertBranch(tenant, dto.branchId);

    const encounter = await this.prisma.encounter.create({
      data: {
        clinicId,
        branchId: dto.branchId ?? patient.branchId,
        patientId: dto.patientId,
        doctorId: dto.doctorId ?? null,
        appointmentId: dto.appointmentId ?? null,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        chiefComplaint: dto.chiefComplaint ?? null,
        historyOfPresentIllness: dto.historyOfPresentIllness ?? null,
        examinationFindings: dto.examinationFindings ?? null,
        treatmentPlan: dto.treatmentPlan ?? null,
        notes: dto.notes ?? null,
        createdById: actorId,
      },
      include: ENCOUNTER_INCLUDE,
    });
    await this.audit.log({ clinicId, actorId, action: 'encounter.create', entityType: 'Encounter', entityId: encounter.id });
    return encounter;
  }

  async getById(tenant: TenantContext, actorId: string, encounterId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const encounter = await this.prisma.encounter.findFirst({ where: { id: encounterId, clinicId }, include: ENCOUNTER_INCLUDE });
    if (!encounter) throw new NotFoundException({ code: 'ENCOUNTER_NOT_FOUND', message: 'الزيارة غير موجودة.' });
    await this.audit.log({ clinicId, actorId, action: 'encounter.view', entityType: 'Encounter', entityId: encounterId });
    return encounter;
  }

  async list(tenant: TenantContext, patientId?: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.encounter.findMany({
      where: { clinicId, ...(patientId ? { patientId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { patient: true, doctor: true },
    });
  }

  async update(tenant: TenantContext, actorId: string, encounterId: string, dto: UpdateEncounterDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, encounterId);
    const updated = await this.prisma.encounter.update({ where: { id: encounterId }, data: dto, include: ENCOUNTER_INCLUDE });
    await this.audit.log({ clinicId, actorId, action: 'encounter.update', entityType: 'Encounter', entityId: encounterId });
    return updated;
  }

  async complete(tenant: TenantContext, actorId: string, encounterId: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, encounterId);
    const updated = await this.prisma.encounter.update({
      where: { id: encounterId },
      data: { status: 'COMPLETED', completedAt: new Date() },
      include: ENCOUNTER_INCLUDE,
    });
    await this.audit.log({ clinicId, actorId, action: 'encounter.complete', entityType: 'Encounter', entityId: encounterId });
    return updated;
  }

  async addDiagnosis(tenant: TenantContext, actorId: string, encounterId: string, dto: AddDiagnosisDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, encounterId);
    const diagnosis = await this.prisma.diagnosis.upsert({
      where: { id: 'none' },
      create: { name: dto.name, code: dto.code ?? null },
      update: {},
    }).catch(async () => {
      const existing = await this.prisma.diagnosis.findFirst({ where: { name: dto.name } });
      if (existing) return existing;
      return this.prisma.diagnosis.create({ data: { name: dto.name, code: dto.code ?? null } });
    });
    const link = await this.prisma.encounterDiagnosis.create({
      data: { encounterId, diagnosisId: diagnosis.id, isPrimary: dto.isPrimary ?? false, notes: dto.notes ?? null },
    });
    await this.audit.log({ clinicId, actorId, action: 'encounter.add_diagnosis', entityType: 'Encounter', entityId: encounterId });
    return link;
  }

  async addVitals(tenant: TenantContext, actorId: string, encounterId: string, dto: AddVitalsDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, encounterId);
    const dec = (v?: number) => (v !== undefined ? new Prisma.Decimal(v) : null);
    const vitals = await this.prisma.vitalSign.create({
      data: {
        encounterId,
        temperature: dec(dto.temperature),
        pulse: dto.pulse ?? null,
        bloodPressureSystolic: dto.bloodPressureSystolic ?? null,
        bloodPressureDiastolic: dto.bloodPressureDiastolic ?? null,
        respiratoryRate: dto.respiratoryRate ?? null,
        oxygenSaturation: dec(dto.oxygenSaturation),
        weight: dec(dto.weight),
        height: dec(dto.height),
        notes: dto.notes ?? null,
        recordedById: actorId,
      },
    });
    await this.audit.log({ clinicId, actorId, action: 'encounter.add_vitals', entityType: 'Encounter', entityId: encounterId });
    return vitals;
  }

  async addNote(tenant: TenantContext, actorId: string, encounterId: string, dto: AddNoteDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    await this.getById(tenant, actorId, encounterId);
    const note = await this.prisma.clinicalNote.create({
      data: { encounterId, title: dto.title ?? null, content: dto.content, templateId: dto.templateId ?? null, createdById: actorId },
    });
    await this.audit.log({ clinicId, actorId, action: 'encounter.add_note', entityType: 'Encounter', entityId: encounterId });
    return note;
  }
}
