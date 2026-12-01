import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { TenantContext } from '@clinicpro/types';
import { PrismaService } from '../../prisma/prisma.service';
import { TenantService } from '../../common/services/tenant.service';
import { AuditService } from '../audit/audit.service';
import { paginate, parsePagination } from '../../common/utils/pagination';
import {
  CreateInventoryItemDto,
  CreateInventoryMovementDto,
  CreatePurchaseOrderDto,
  CreateSupplierDto,
  InventoryMovementTypeDto,
  UpdateInventoryItemDto,
} from './dto/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly audit: AuditService,
  ) {}

  async listItems(tenant: TenantContext, query: { page?: number; pageSize?: number; search?: string; lowStockOnly?: boolean }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const search = query.search?.trim();
    const where: Prisma.InventoryItemWhereInput = {
      clinicId,
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { nameAr: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
              { category: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({
        where,
        include: { batches: { orderBy: { expiryDate: 'asc' }, take: 5 } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.inventoryItem.count({ where }),
    ]);

    const filtered = query.lowStockOnly ? items.filter((item) => item.currentStock <= item.minStock) : items;
    return paginate(filtered, page, pageSize, query.lowStockOnly ? filtered.length : total);
  }

  async createItem(tenant: TenantContext, actorId: string, dto: CreateInventoryItemDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const sku = dto.sku?.trim() || null;
    if (sku) {
      const duplicate = await this.prisma.inventoryItem.findFirst({ where: { clinicId, sku, deletedAt: null } });
      if (duplicate) {
        throw new ConflictException({ code: 'SKU_EXISTS', message: 'رمز الصنف (SKU) مسجل بالفعل.' });
      }
    }

    const initialStock = dto.initialStock ?? 0;
    const item = await this.prisma.$transaction(async (tx) => {
      const created = await tx.inventoryItem.create({
        data: {
          clinicId,
          sku,
          name: dto.name.trim(),
          nameAr: dto.nameAr?.trim() ?? null,
          category: dto.category?.trim() ?? null,
          unit: dto.unit?.trim() || 'piece',
          minStock: dto.minStock ?? 0,
          currentStock: initialStock,
        },
      });
      if (initialStock > 0) {
        await tx.inventoryMovement.create({
          data: {
            clinicId,
            itemId: created.id,
            type: 'IN',
            quantity: initialStock,
            reason: 'رصيد افتتاحي',
            createdById: actorId,
          },
        });
      }
      return created;
    });

    await this.audit.log({
      clinicId,
      actorId,
      action: 'inventory_item.create',
      entityType: 'InventoryItem',
      entityId: item.id,
    });
    return item;
  }

  async updateItem(tenant: TenantContext, actorId: string, id: string, dto: UpdateInventoryItemDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const existing = await this.prisma.inventoryItem.findFirst({ where: { id, clinicId, deletedAt: null } });
    if (!existing) throw new NotFoundException({ code: 'ITEM_NOT_FOUND', message: 'الصنف غير موجود.' });
    const updated = await this.prisma.inventoryItem.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.nameAr !== undefined ? { nameAr: dto.nameAr.trim() || null } : {}),
        ...(dto.category !== undefined ? { category: dto.category.trim() || null } : {}),
        ...(dto.unit !== undefined ? { unit: dto.unit.trim() || 'piece' } : {}),
        ...(dto.minStock !== undefined ? { minStock: dto.minStock } : {}),
      },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'inventory_item.update',
      entityType: 'InventoryItem',
      entityId: id,
    });
    return updated;
  }

  async recordMovement(tenant: TenantContext, actorId: string, dto: CreateInventoryMovementDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.type !== InventoryMovementTypeDto.ADJUSTMENT && dto.quantity < 1) {
      throw new BadRequestException({ code: 'INVALID_QUANTITY', message: 'الكمية يجب أن تكون أكبر من صفر.' });
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findFirst({ where: { id: dto.itemId, clinicId, deletedAt: null } });
      if (!item) throw new NotFoundException({ code: 'ITEM_NOT_FOUND', message: 'الصنف غير موجود.' });

      let nextStock = item.currentStock;
      if (dto.type === InventoryMovementTypeDto.IN) {
        nextStock = item.currentStock + dto.quantity;
      } else if (dto.type === InventoryMovementTypeDto.OUT) {
        if (item.currentStock < dto.quantity) {
          throw new BadRequestException({
            code: 'INSUFFICIENT_STOCK',
            message: `الرصيد المتاح (${item.currentStock}) أقل من الكمية المطلوبة (${dto.quantity}).`,
          });
        }
        nextStock = item.currentStock - dto.quantity;
      } else {
        nextStock = dto.quantity;
      }

      const updatedItem = await tx.inventoryItem.update({
        where: { id: item.id },
        data: { currentStock: nextStock },
      });

      if (dto.type === InventoryMovementTypeDto.IN && (dto.batchNumber || dto.expiryDate)) {
        await tx.inventoryBatch.create({
          data: {
            clinicId,
            itemId: item.id,
            batchNumber: dto.batchNumber?.trim() ?? null,
            quantity: dto.quantity,
            expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
          },
        });
      }

      const movement = await tx.inventoryMovement.create({
        data: {
          clinicId,
          itemId: item.id,
          type: dto.type,
          quantity: dto.quantity,
          reason: dto.reason?.trim() ?? null,
          createdById: actorId,
        },
        include: { item: { select: { id: true, name: true, nameAr: true, unit: true } } },
      });

      return { movement, item: updatedItem };
    });

    await this.audit.log({
      clinicId,
      actorId,
      action: 'inventory_movement.create',
      entityType: 'InventoryMovement',
      entityId: result.movement.id,
      metadata: { itemId: dto.itemId, type: dto.type, quantity: dto.quantity, nextStock: result.item.currentStock },
    });
    return result;
  }

  async listMovements(tenant: TenantContext, query: { page?: number; pageSize?: number; itemId?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.InventoryMovementWhereInput = {
      clinicId,
      ...(query.itemId ? { itemId: query.itemId } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.inventoryMovement.findMany({
        where,
        include: { item: { select: { id: true, name: true, nameAr: true, unit: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.inventoryMovement.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async listSuppliers(tenant: TenantContext) {
    const clinicId = this.tenantService.requireClinic(tenant);
    return this.prisma.supplier.findMany({
      where: { clinicId },
      include: { _count: { select: { purchaseOrders: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSupplier(tenant: TenantContext, actorId: string, dto: CreateSupplierDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const supplier = await this.prisma.supplier.create({
      data: {
        clinicId,
        name: dto.name.trim(),
        contactPerson: dto.contactPerson?.trim() ?? null,
        phone: dto.phone?.trim() ?? null,
        email: dto.email?.trim() ?? null,
        address: dto.address?.trim() ?? null,
      },
    });
    await this.audit.log({
      clinicId,
      actorId,
      action: 'supplier.create',
      entityType: 'Supplier',
      entityId: supplier.id,
    });
    return supplier;
  }

  async listPurchaseOrders(tenant: TenantContext, query: { page?: number; pageSize?: number; status?: string }) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const { page, pageSize, skip, take } = parsePagination(query);
    const where: Prisma.PurchaseOrderWhereInput = {
      clinicId,
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({
        where,
        include: {
          supplier: { select: { id: true, name: true } },
          items: { include: { item: { select: { id: true, name: true, nameAr: true, unit: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.purchaseOrder.count({ where }),
    ]);
    return paginate(data, page, pageSize, total);
  }

  async createPurchaseOrder(tenant: TenantContext, actorId: string, dto: CreatePurchaseOrderDto) {
    const clinicId = this.tenantService.requireClinic(tenant);
    if (dto.supplierId) {
      const supplier = await this.prisma.supplier.findFirst({ where: { id: dto.supplierId, clinicId } });
      if (!supplier) throw new NotFoundException({ code: 'SUPPLIER_NOT_FOUND', message: 'المورد غير موجود.' });
    }

    const itemIds = Array.from(new Set(dto.items.map((item) => item.itemId)));
    const existingItems = await this.prisma.inventoryItem.findMany({
      where: { clinicId, id: { in: itemIds }, deletedAt: null },
      select: { id: true },
    });
    if (existingItems.length !== itemIds.length) {
      throw new NotFoundException({ code: 'ITEM_NOT_FOUND', message: 'أحد الأصناف المحددة غير موجود.' });
    }

    const computedItems = dto.items.map((line) => {
      const unitPrice = new Prisma.Decimal(line.unitPrice).toDecimalPlaces(2);
      const lineTotal = unitPrice.mul(line.quantity).toDecimalPlaces(2);
      return { itemId: line.itemId, quantity: line.quantity, unitPrice, lineTotal };
    });
    const total = computedItems.reduce((acc, line) => acc.plus(line.lineTotal), new Prisma.Decimal(0)).toDecimalPlaces(2);

    const po = await this.prisma.$transaction(async (tx) => {
      const count = await tx.purchaseOrder.count({ where: { clinicId } });
      const stamp = new Date().toISOString().slice(0, 7).replace('-', '');
      const number = `PO-${stamp}-${String(count + 1).padStart(4, '0')}`;
      return tx.purchaseOrder.create({
        data: {
          clinicId,
          supplierId: dto.supplierId ?? null,
          number,
          status: 'ORDERED',
          total,
          orderedAt: new Date(),
          createdById: actorId,
          items: { create: computedItems },
        },
        include: {
          supplier: { select: { id: true, name: true } },
          items: { include: { item: { select: { id: true, name: true, unit: true } } } },
        },
      });
    });

    await this.audit.log({
      clinicId,
      actorId,
      action: 'purchase_order.create',
      entityType: 'PurchaseOrder',
      entityId: po.id,
      metadata: { number: po.number, total: po.total.toFixed(2) },
    });
    return po;
  }

  async receivePurchaseOrder(tenant: TenantContext, actorId: string, id: string) {
    const clinicId = this.tenantService.requireClinic(tenant);
    const updated = await this.prisma.$transaction(async (tx) => {
      const po = await tx.purchaseOrder.findFirst({
        where: { id, clinicId },
        include: { items: true },
      });
      if (!po) throw new NotFoundException({ code: 'PURCHASE_ORDER_NOT_FOUND', message: 'أمر الشراء غير موجود.' });
      if (po.status === 'RECEIVED') {
        throw new ConflictException({ code: 'ALREADY_RECEIVED', message: 'تم استلام أمر الشراء بالفعل.' });
      }
      if (po.status === 'CANCELLED') {
        throw new BadRequestException({ code: 'ORDER_CANCELLED', message: 'لا يمكن استلام أمر شراء ملغى.' });
      }

      for (const line of po.items) {
        await tx.inventoryItem.update({
          where: { id: line.itemId },
          data: { currentStock: { increment: line.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            clinicId,
            itemId: line.itemId,
            type: 'IN',
            quantity: line.quantity,
            reason: `استلام أمر شراء ${po.number}`,
            referenceId: po.id,
            createdById: actorId,
          },
        });
      }

      return tx.purchaseOrder.update({
        where: { id: po.id },
        data: { status: 'RECEIVED', receivedAt: new Date() },
        include: {
          supplier: { select: { id: true, name: true } },
          items: { include: { item: { select: { id: true, name: true, unit: true } } } },
        },
      });
    });

    await this.audit.log({
      clinicId,
      actorId,
      action: 'purchase_order.receive',
      entityType: 'PurchaseOrder',
      entityId: id,
    });
    return updated;
  }
}
