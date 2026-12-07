import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RawMaterial,
  BomItem,
  ProductionOrder,
  GarmentStyle,
  MaterialConsumption,
} from '../../database/entities';
import { CreateMaterialDto, AdjustStockDto } from './dto/inventory.dto';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { orderScope, unitHidden, forUnitStyles, forUnitOrders } from '../../common/unit-context';


@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(RawMaterial)
    private readonly materialRepo: Repository<RawMaterial>,
    @InjectRepository(BomItem)
    private readonly bomRepo: Repository<BomItem>,
    @InjectRepository(ProductionOrder)
    private readonly orderRepo: Repository<ProductionOrder>,
    @InjectRepository(GarmentStyle)
    private readonly styleRepo: Repository<GarmentStyle>,
    @InjectRepository(MaterialConsumption)
    private readonly consumptionRepo: Repository<MaterialConsumption>,
    private readonly auditService: AuditService,
  ) {}

  async getMaterials(tenantId: string, filters?: { category?: string; search?: string }) {
    let items = unitHidden(
      await this.materialRepo.find({
        where: { tenantId },
        order: { sku: 'ASC' },
      }),
    );

    if (filters?.category && filters.category !== 'ALL') {
      items = items.filter((m) => m.category === filters.category);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (m) =>
          m.sku.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.supplierName.toLowerCase().includes(q),
      );
    }

    const now = Date.now();
    return items.map((m) => {
      const availableStock = Math.max(0, Math.round((m.currentStock - m.reservedStock) * 100) / 100);
      const daysSinceMovement = m.lastMovementDate
        ? Math.floor((now - new Date(m.lastMovementDate).getTime()) / (1000 * 60 * 60 * 24))
        : 0;
      const isSlowMoving =
        daysSinceMovement > 60 && m.currentStock > m.monthlyAvgConsumption * 6;
      const stockValueUsd = Math.round(m.currentStock * m.unitCost * 100) / 100;
      const daysOfCover =
        m.monthlyAvgConsumption > 0
          ? Math.round((availableStock / (m.monthlyAvgConsumption / 30)) * 10) / 10
          : 999;

      let stockHealth: 'CRITICAL' | 'LOW' | 'HEALTHY' | 'EXCESS' = 'HEALTHY';
      if (availableStock <= m.safetyStock * 0.6 || availableStock === 0) {
        stockHealth = 'CRITICAL';
      } else if (m.currentStock <= m.reorderLevel) {
        stockHealth = 'LOW';
      } else if (isSlowMoving) {
        stockHealth = 'EXCESS';
      }

      return {
        ...m,
        availableStock,
        daysSinceMovement,
        isSlowMoving,
        stockValueUsd,
        daysOfCover,
        stockHealth,
      };
    });
  }

  async createMaterial(actor: AuthUser, dto: CreateMaterialDto) {
    const existing = await this.materialRepo.findOne({
      where: { tenantId: actor.tenantId, sku: dto.sku.trim() },
    });
    if (existing) {
      throw new ConflictException(`SKU ${dto.sku} already exists.`);
    }

    const saved = await this.materialRepo.save(
      this.materialRepo.create({
        tenantId: actor.tenantId,
        sku: dto.sku.trim().toUpperCase(),
        name: dto.name.trim(),
        category: dto.category,
        unit: dto.unit.trim(),
        currentStock: dto.currentStock,
        reservedStock: 0,
        reorderLevel: dto.reorderLevel,
        safetyStock: dto.safetyStock,
        unitCost: dto.unitCost,
        supplierName: dto.supplierName.trim(),
        leadTimeDays: dto.leadTimeDays,
        lastMovementDate: new Date(),
        monthlyAvgConsumption: dto.reorderLevel * 0.8,
        isDemo: false,
      }),
    );

    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'CREATE_MATERIAL',
      resource: 'RawMaterial',
      resourceId: saved.id,
      metadata: { sku: saved.sku, currentStock: saved.currentStock },
    });

    return saved;
  }

  async adjustStock(actor: AuthUser, id: string, dto: AdjustStockDto) {
    const mat = await this.materialRepo.findOne({ where: { id, tenantId: actor.tenantId } });
    if (!mat) throw new NotFoundException('Raw material not found');

    const nextStock = mat.currentStock + dto.delta;
    if (nextStock < 0) {
      throw new BadRequestException('Stock adjustment cannot result in negative inventory.');
    }

    mat.currentStock = Math.round(nextStock * 100) / 100;
    mat.lastMovementDate = new Date();
    const saved = await this.materialRepo.save(mat);

    await this.auditService.log({
      tenantId: actor.tenantId,
      userId: actor.userId,
      userEmail: actor.email,
      userRole: actor.role,
      action: 'ADJUST_STOCK',
      resource: 'RawMaterial',
      resourceId: saved.id,
      metadata: { sku: saved.sku, delta: dto.delta, newStock: saved.currentStock, reason: dto.reason },
    });

    return saved;
  }

  async getShortageAnalysis(tenantId: string) {
    const [materials, allBomItems, orders, allStyles] = await Promise.all([
      this.getMaterials(tenantId),
      this.bomRepo.find({ where: { tenantId } }),
      this.orderRepo.find({ where: orderScope(tenantId) }),
      this.styleRepo.find({ where: { tenantId } }),
    ]);
    const bomItems = forUnitStyles(allBomItems, orders, (b) => b.styleId);
    const styles = forUnitStyles(allStyles, orders, (s) => s.id);

    const pendingOrders = orders.filter((o) => o.status !== 'COMPLETED');
    const styleMap = new Map(styles.map((s) => [s.id, s]));

    // BOM Explosion across all pending orders
    const reqByMaterial = new Map<
      string,
      {
        grossRequired: number;
        affectedOrders: Array<{
          orderNumber: string;
          buyer: string;
          styleCode: string;
          remainingUnits: number;
          requiredQty: number;
          dueDate: string;
        }>;
      }
    >();

    for (const order of pendingOrders) {
      const remainingUnits = Math.max(0, order.plannedQty - order.completedQty);
      if (remainingUnits === 0) continue;

      const orderBoms = bomItems.filter((b) => b.styleId === order.styleId);
      const style = styleMap.get(order.styleId);

      for (const bom of orderBoms) {
        const factor = 1 + (bom.wastagePct || 0) / 100;
        const requiredQty = Math.round(remainingUnits * bom.quantityPerUnit * factor * 100) / 100;

        const entry = reqByMaterial.get(bom.materialId) || {
          grossRequired: 0,
          affectedOrders: [],
        };
        entry.grossRequired = Math.round((entry.grossRequired + requiredQty) * 100) / 100;
        entry.affectedOrders.push({
          orderNumber: order.orderNumber,
          buyer: order.buyer,
          styleCode: style?.styleCode || 'N/A',
          remainingUnits,
          requiredQty,
          dueDate: order.dueDate,
        });
        reqByMaterial.set(bom.materialId, entry);
      }
    }

    const analysis = materials.map((mat) => {
      const req = reqByMaterial.get(mat.id) || { grossRequired: 0, affectedOrders: [] };
      const netShortage = Math.max(
        0,
        Math.round((req.grossRequired - mat.availableStock) * 100) / 100,
      );
      const safetyDeficit = Math.max(
        0,
        Math.round((req.grossRequired + mat.safetyStock - mat.availableStock) * 100) / 100,
      );
      const recommendedReplenishmentQty =
        safetyDeficit > 0 ? Math.ceil(safetyDeficit / 10) * 10 : 0;
      const estimatedReplenishmentCostUsd =
        Math.round(recommendedReplenishmentQty * mat.unitCost * 100) / 100;

      return {
        materialId: mat.id,
        sku: mat.sku,
        name: mat.name,
        category: mat.category,
        unit: mat.unit,
        currentStock: mat.currentStock,
        reservedStock: mat.reservedStock,
        availableStock: mat.availableStock,
        safetyStock: mat.safetyStock,
        reorderLevel: mat.reorderLevel,
        grossRequiredForPendingOrders: req.grossRequired,
        netShortage,
        recommendedReplenishmentQty,
        estimatedReplenishmentCostUsd,
        supplierName: mat.supplierName,
        leadTimeDays: mat.leadTimeDays,
        affectedOrders: req.affectedOrders,
        hasShortage: netShortage > 0,
        severity:
          netShortage > 0 && mat.availableStock < req.grossRequired * 0.5
            ? 'CRITICAL'
            : netShortage > 0
              ? 'HIGH'
              : mat.currentStock <= mat.reorderLevel
                ? 'MEDIUM'
                : 'OK',
      };
    });

    const shortages = analysis
      .filter((a) => a.hasShortage || a.severity !== 'OK')
      .sort((a, b) => b.netShortage - a.netShortage);

    return {
      pendingOrdersCount: pendingOrders.length,
      totalMaterialsChecked: analysis.length,
      shortageCount: analysis.filter((a) => a.hasShortage).length,
      totalEstimatedReplenishmentUsd: Math.round(
        shortages.reduce((s, x) => s + x.estimatedReplenishmentCostUsd, 0) * 100,
      ) / 100,
      shortages,
      allRequirements: analysis,
    };
  }

  async getSlowMovingInventory(tenantId: string) {
    const materials = await this.getMaterials(tenantId);
    const slowMoving = materials.filter((m) => m.isSlowMoving);
    const totalTiedCapitalUsd = Math.round(
      slowMoving.reduce((s, m) => s + m.stockValueUsd, 0) * 100,
    ) / 100;

    return {
      count: slowMoving.length,
      totalTiedCapitalUsd,
      items: slowMoving,
    };
  }

  async getConsumptionAnalytics(tenantId: string) {
    const [allConsumptions, allMaterials, orders] = await Promise.all([
      this.consumptionRepo.find({ where: { tenantId }, order: { recordedDate: 'DESC' } }),
      this.materialRepo.find({ where: { tenantId } }),
      this.orderRepo.find({ where: orderScope(tenantId) }),
    ]);
    const consumptions = forUnitOrders(allConsumptions, orders);
    const materials = unitHidden(allMaterials);

    const matMap = new Map(materials.map((m) => [m.id, m]));
    const orderMap = new Map(orders.map((o) => [o.id, o]));

    return consumptions.map((c) => {
      const mat = matMap.get(c.materialId);
      const order = orderMap.get(c.orderId);
      const variance = Math.round((c.actualQty - c.plannedQty) * 100) / 100;
      const variancePct =
        c.plannedQty > 0 ? Math.round((variance / c.plannedQty) * 1000) / 10 : 0;
      return {
        ...c,
        sku: mat?.sku || 'N/A',
        materialName: mat?.name || 'Unknown',
        unit: mat?.unit || 'units',
        orderNumber: order?.orderNumber || 'N/A',
        buyer: order?.buyer || 'N/A',
        variance,
        variancePct,
      };
    });
  }
}
