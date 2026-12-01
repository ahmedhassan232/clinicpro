import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import type { TenantContext } from '@clinicpro/types';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  async dashboard(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

    const [totalPatients, newPatientsMonth, appointmentsToday, revenueToday, revenueMonth, outstanding, expensesMonth] =
      await Promise.all([
        this.prisma.patient.count({ where: { clinicId, deletedAt: null } }),
        this.prisma.patient.count({ where: { clinicId, deletedAt: null, createdAt: { gte: monthStart } } }),
        this.prisma.appointment.count({ where: { clinicId, startsAt: { gte: todayStart } } }),
        this.sumPayments(clinicId, todayStart),
        this.sumPayments(clinicId, monthStart),
        this.prisma.invoice.aggregate({ where: { clinicId, status: { in: ['ISSUED', 'PARTIALLY_PAID'] } }, _sum: { balance: true } }),
        this.prisma.expense.aggregate({ where: { clinicId, expenseDate: { gte: monthStart } }, _sum: { amount: true } }),
      ]);

    const recentAppointments = await this.prisma.appointment.findMany({
      where: { clinicId },
      orderBy: { startsAt: 'desc' },
      take: 10,
      include: { patient: true, doctor: true },
    });

    return {
      totals: {
        totalPatients,
        newPatientsMonth,
        appointmentsToday,
        revenueToday: revenueToday.toFixed(2),
        revenueMonth: revenueMonth.toFixed(2),
        outstanding: (outstanding._sum.balance ?? new Prisma.Decimal(0)).toFixed(2),
        expensesMonth: (expensesMonth._sum.amount ?? new Prisma.Decimal(0)).toFixed(2),
      },
      recentAppointments,
    };
  }

  async revenue(tenant: TenantContext, from?: string, to?: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const total = await this.sumPayments(clinicId, from ? new Date(from) : undefined, to ? new Date(to) : undefined);
    const byMethod = await this.prisma.payment.groupBy({
      by: ['method'],
      where: {
        clinicId,
        status: 'COMPLETED',
        ...(from ? { createdAt: { gte: new Date(from) } } : {}),
        ...(to ? { createdAt: { lte: new Date(to) } } : {}),
      },
      _sum: { amount: true },
      _count: true,
    });
    return { total: total.toFixed(2), byMethod };
  }

  async appointmentsReport(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const byStatus = await this.prisma.appointment.groupBy({
      by: ['status'],
      where: { clinicId },
      _count: true,
    });
    const total = byStatus.reduce((s, r) => s + r._count, 0);
    const completed = byStatus.find((r) => r.status === 'COMPLETED')?._count ?? 0;
    const noShow = byStatus.find((r) => r.status === 'NO_SHOW')?._count ?? 0;
    return {
      byStatus,
      total,
      attendanceRate: total ? Number(((completed / total) * 100).toFixed(2)) : 0,
      noShowRate: total ? Number(((noShow / total) * 100).toFixed(2)) : 0,
    };
  }

  async doctorsReport(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const doctors = await this.prisma.doctor.findMany({
      where: { clinicId, deletedAt: null },
      include: { _count: { select: { appointments: true, encounters: true, prescriptions: true } } },
    });
    return doctors.map((d) => ({
      id: d.id,
      fullName: d.fullName,
      appointments: d._count.appointments,
      encounters: d._count.encounters,
      prescriptions: d._count.prescriptions,
    }));
  }

  async branchesReport(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const branches = await this.prisma.branch.findMany({
      where: { clinicId, deletedAt: null },
      include: { _count: { select: { appointments: true, invoices: true } } },
    });
    const revenue = await this.prisma.payment.groupBy({
      by: ['branchId'],
      where: { clinicId, status: 'COMPLETED' },
      _sum: { amount: true },
    });
    const revenueByBranch = new Map(revenue.map((r) => [r.branchId, r._sum.amount?.toFixed(2) ?? '0.00']));
    return branches.map((b) => ({
      id: b.id,
      name: b.name,
      appointments: b._count.appointments,
      invoices: b._count.invoices,
      revenue: revenueByBranch.get(b.id) ?? '0.00',
    }));
  }

  private async sumPayments(clinicId: string, from?: Date, to?: Date): Promise<Prisma.Decimal> {
    const agg = await this.prisma.payment.aggregate({
      where: {
        clinicId,
        status: 'COMPLETED',
        ...(from ? { createdAt: { gte: from } } : {}),
        ...(to ? { createdAt: { lte: to } } : {}),
      },
      _sum: { amount: true },
    });
    return agg._sum.amount ?? new Prisma.Decimal(0);
  }
}
