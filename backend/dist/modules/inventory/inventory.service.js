"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const audit_service_1 = require("../audit/audit.service");
let InventoryService = class InventoryService {
    materialRepo;
    bomRepo;
    orderRepo;
    styleRepo;
    consumptionRepo;
    auditService;
    constructor(materialRepo, bomRepo, orderRepo, styleRepo, consumptionRepo, auditService) {
        this.materialRepo = materialRepo;
        this.bomRepo = bomRepo;
        this.orderRepo = orderRepo;
        this.styleRepo = styleRepo;
        this.consumptionRepo = consumptionRepo;
        this.auditService = auditService;
    }
    async getMaterials(tenantId, filters) {
        let items = await this.materialRepo.find({
            where: { tenantId },
            order: { sku: 'ASC' },
        });
        if (filters?.category && filters.category !== 'ALL') {
            items = items.filter((m) => m.category === filters.category);
        }
        if (filters?.search) {
            const q = filters.search.toLowerCase();
            items = items.filter((m) => m.sku.toLowerCase().includes(q) ||
                m.name.toLowerCase().includes(q) ||
                m.supplierName.toLowerCase().includes(q));
        }
        const now = Date.now();
        return items.map((m) => {
            const availableStock = Math.max(0, Math.round((m.currentStock - m.reservedStock) * 100) / 100);
            const daysSinceMovement = m.lastMovementDate
                ? Math.floor((now - new Date(m.lastMovementDate).getTime()) / (1000 * 60 * 60 * 24))
                : 0;
            const isSlowMoving = daysSinceMovement > 60 && m.currentStock > m.monthlyAvgConsumption * 6;
            const stockValueUsd = Math.round(m.currentStock * m.unitCost * 100) / 100;
            const daysOfCover = m.monthlyAvgConsumption > 0
                ? Math.round((availableStock / (m.monthlyAvgConsumption / 30)) * 10) / 10
                : 999;
            let stockHealth = 'HEALTHY';
            if (availableStock <= m.safetyStock * 0.6 || availableStock === 0) {
                stockHealth = 'CRITICAL';
            }
            else if (m.currentStock <= m.reorderLevel) {
                stockHealth = 'LOW';
            }
            else if (isSlowMoving) {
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
    async createMaterial(actor, dto) {
        const existing = await this.materialRepo.findOne({
            where: { tenantId: actor.tenantId, sku: dto.sku.trim() },
        });
        if (existing) {
            throw new common_1.ConflictException(`SKU ${dto.sku} already exists.`);
        }
        const saved = await this.materialRepo.save(this.materialRepo.create({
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
        }));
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
    async adjustStock(actor, id, dto) {
        const mat = await this.materialRepo.findOne({ where: { id, tenantId: actor.tenantId } });
        if (!mat)
            throw new common_1.NotFoundException('Raw material not found');
        const nextStock = mat.currentStock + dto.delta;
        if (nextStock < 0) {
            throw new common_1.BadRequestException('Stock adjustment cannot result in negative inventory.');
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
    async getShortageAnalysis(tenantId) {
        const [materials, bomItems, orders, styles] = await Promise.all([
            this.getMaterials(tenantId),
            this.bomRepo.find({ where: { tenantId } }),
            this.orderRepo.find({ where: { tenantId } }),
            this.styleRepo.find({ where: { tenantId } }),
        ]);
        const pendingOrders = orders.filter((o) => o.status !== 'COMPLETED');
        const styleMap = new Map(styles.map((s) => [s.id, s]));
        const reqByMaterial = new Map();
        for (const order of pendingOrders) {
            const remainingUnits = Math.max(0, order.plannedQty - order.completedQty);
            if (remainingUnits === 0)
                continue;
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
            const netShortage = Math.max(0, Math.round((req.grossRequired - mat.availableStock) * 100) / 100);
            const safetyDeficit = Math.max(0, Math.round((req.grossRequired + mat.safetyStock - mat.availableStock) * 100) / 100);
            const recommendedReplenishmentQty = safetyDeficit > 0 ? Math.ceil(safetyDeficit / 10) * 10 : 0;
            const estimatedReplenishmentCostUsd = Math.round(recommendedReplenishmentQty * mat.unitCost * 100) / 100;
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
                severity: netShortage > 0 && mat.availableStock < req.grossRequired * 0.5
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
            totalEstimatedReplenishmentUsd: Math.round(shortages.reduce((s, x) => s + x.estimatedReplenishmentCostUsd, 0) * 100) / 100,
            shortages,
            allRequirements: analysis,
        };
    }
    async getSlowMovingInventory(tenantId) {
        const materials = await this.getMaterials(tenantId);
        const slowMoving = materials.filter((m) => m.isSlowMoving);
        const totalTiedCapitalUsd = Math.round(slowMoving.reduce((s, m) => s + m.stockValueUsd, 0) * 100) / 100;
        return {
            count: slowMoving.length,
            totalTiedCapitalUsd,
            items: slowMoving,
        };
    }
    async getConsumptionAnalytics(tenantId) {
        const [consumptions, materials, orders] = await Promise.all([
            this.consumptionRepo.find({ where: { tenantId }, order: { recordedDate: 'DESC' } }),
            this.materialRepo.find({ where: { tenantId } }),
            this.orderRepo.find({ where: { tenantId } }),
        ]);
        const matMap = new Map(materials.map((m) => [m.id, m]));
        const orderMap = new Map(orders.map((o) => [o.id, o]));
        return consumptions.map((c) => {
            const mat = matMap.get(c.materialId);
            const order = orderMap.get(c.orderId);
            const variance = Math.round((c.actualQty - c.plannedQty) * 100) / 100;
            const variancePct = c.plannedQty > 0 ? Math.round((variance / c.plannedQty) * 1000) / 10 : 0;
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
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.RawMaterial)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.BomItem)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.ProductionOrder)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.GarmentStyle)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.MaterialConsumption)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        audit_service_1.AuditService])
], InventoryService);
//# sourceMappingURL=inventory.service.js.map