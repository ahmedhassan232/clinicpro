import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { TenantContext } from '@clinicpro/types';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import { paginate, parsePagination } from '../../common/utils/pagination';
import { CreateSupportMessageDto, CreateSupportTicketDto, UpdateSupportTicketDto } from './dto/support.dto';

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async listClinicTickets(tenant: TenantContext, query: { page?: number; pageSize?: number; status?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.SupportTicketWhereInput = {
      clinicId,
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: { messages: { orderBy: { createdAt: 'asc' } } },
        orderBy: { updatedAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async createClinicTicket(tenant: TenantContext, actorId: string, dto: CreateSupportTicketDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const ticket = await this.prisma.supportTicket.create({
      data: {
        clinicId,
        subject: dto.subject.trim(),
        category: dto.category?.trim() ?? null,
        priority: dto.priority ?? 'MEDIUM',
        status: 'OPEN',
        createdById: actorId,
        messages: {
          create: {
            senderId: actorId,
            body: dto.message.trim(),
            isStaff: false,
          },
        },
      },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'support_ticket.create',
      entityType: 'SupportTicket',
      entityId: ticket.id,
    });
    return ticket;
  }

  async addClinicMessage(tenant: TenantContext, actorId: string, ticketId: string, dto: CreateSupportMessageDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const ticket = await this.prisma.supportTicket.findFirst({ where: { id: ticketId, clinicId } });
    if (!ticket) throw new NotFoundException({ code: 'TICKET_NOT_FOUND', message: 'تذكرة الدعم غير موجودة.' });
    const message = await this.prisma.supportMessage.create({
      data: {
        ticketId,
        senderId: actorId,
        body: dto.body.trim(),
        isStaff: false,
      },
    });
    await this.prisma.supportTicket.update({ where: { id: ticketId }, data: { updatedAt: new Date() } });
    return message;
  }

  async listAdminTickets(query: { page?: number; pageSize?: number; status?: string }) {
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.SupportTicketWhereInput = {
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        include: {
          clinic: { select: { id: true, name: true, nameAr: true } },
          messages: { orderBy: { createdAt: 'asc' } },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.supportTicket.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async updateAdminTicket(actorId: string, ticketId: string, dto: UpdateSupportTicketDto) {
    const existing = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!existing) throw new NotFoundException({ code: 'TICKET_NOT_FOUND', message: 'تذكرة الدعم غير موجودة.' });
    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
      },
      include: { clinic: { select: { id: true, name: true } }, messages: { orderBy: { createdAt: 'asc' } } },
    });
    await this.audit.log({
      clinicId: existing.clinicId ?? undefined,
      actorId,
      action: 'support_ticket.update',
      entityType: 'SupportTicket',
      entityId: ticketId,
      metadata: { status: dto.status, priority: dto.priority },
    });
    return updated;
  }

  async addAdminMessage(actorId: string, ticketId: string, dto: CreateSupportMessageDto) {
    const existing = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!existing) throw new NotFoundException({ code: 'TICKET_NOT_FOUND', message: 'تذكرة الدعم غير موجودة.' });
    const [message] = await this.prisma.$transaction([
      this.prisma.supportMessage.create({
        data: {
          ticketId,
          senderId: actorId,
          body: dto.body.trim(),
          isStaff: true,
        },
      }),
      this.prisma.supportTicket.update({
        where: { id: ticketId },
        data: {
          assignedToId: existing.assignedToId ?? actorId,
          ...(existing.status === 'OPEN' ? { status: 'IN_PROGRESS' } : {}),
        },
      }),
    ]);
    await this.audit.log({
      clinicId: existing.clinicId ?? undefined,
      actorId,
      action: 'support_ticket.reply',
      entityType: 'SupportTicket',
      entityId: ticketId,
    });
    return message;
  }
}
