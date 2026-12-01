import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@clinicpro/shared';
import type { TenantContext } from '@clinicpro/types';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CurrentTenant, CurrentUser } from '../../common/decorators/current-user.decorator';
import { InventoryService } from './inventory.service';
import {
  CreateInventoryItemDto,
  CreateInventoryMovementDto,
  CreatePurchaseOrderDto,
  CreateSupplierDto,
  UpdateInventoryItemDto,
} from './dto/inventory.dto';

@ApiTags('Inventory')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('items')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  listItems(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string,
    @Query('lowStockOnly') lowStockOnly?: string,
  ) {
    return this.inventory.listItems(tenant, {
      page: Number(page),
      pageSize: Number(pageSize),
      search,
      lowStockOnly: lowStockOnly === 'true',
    });
  }

  @Post('items')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  createItem(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateInventoryItemDto,
  ) {
    return this.inventory.createItem(tenant, user.id, dto);
  }

  @Patch('items/:id')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  updateItem(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateInventoryItemDto,
  ) {
    return this.inventory.updateItem(tenant, user.id, id, dto);
  }

  @Get('movements')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  listMovements(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('itemId') itemId?: string,
  ) {
    return this.inventory.listMovements(tenant, { page: Number(page), pageSize: Number(pageSize), itemId });
  }

  @Post('movements')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  recordMovement(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateInventoryMovementDto,
  ) {
    return this.inventory.recordMovement(tenant, user.id, dto);
  }

  @Get('suppliers')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  listSuppliers(@CurrentTenant() tenant: TenantContext) {
    return this.inventory.listSuppliers(tenant);
  }

  @Post('suppliers')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  createSupplier(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateSupplierDto,
  ) {
    return this.inventory.createSupplier(tenant, user.id, dto);
  }

  @Get('purchase-orders')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  listPurchaseOrders(
    @CurrentTenant() tenant: TenantContext,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
  ) {
    return this.inventory.listPurchaseOrders(tenant, { page: Number(page), pageSize: Number(pageSize), status });
  }

  @Post('purchase-orders')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  createPurchaseOrder(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Body() dto: CreatePurchaseOrderDto,
  ) {
    return this.inventory.createPurchaseOrder(tenant, user.id, dto);
  }

  @Post('purchase-orders/:id/receive')
  @Permissions(PERMISSIONS.INVENTORY_MANAGE)
  receivePurchaseOrder(
    @CurrentTenant() tenant: TenantContext,
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.inventory.receivePurchaseOrder(tenant, user.id, id);
  }
}
