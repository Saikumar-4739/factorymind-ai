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
var SeedService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeedService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bcrypt = require("bcryptjs");
const entities_1 = require("./entities");
const role_enum_1 = require("../common/enums/role.enum");
function formatDate(d) {
    return d.toISOString().slice(0, 10);
}
function addDays(base, days) {
    const copy = new Date(base);
    copy.setDate(copy.getDate() + days);
    return copy;
}
let SeedService = SeedService_1 = class SeedService {
    tenantRepo;
    userRepo;
    lineRepo;
    styleRepo;
    materialRepo;
    bomRepo;
    orderRepo;
    logRepo;
    consumptionRepo;
    alertRepo;
    approvalRepo;
    aiConfigRepo;
    chatSessionRepo;
    chatMessageRepo;
    reportRepo;
    logger = new common_1.Logger(SeedService_1.name);
    constructor(tenantRepo, userRepo, lineRepo, styleRepo, materialRepo, bomRepo, orderRepo, logRepo, consumptionRepo, alertRepo, approvalRepo, aiConfigRepo, chatSessionRepo, chatMessageRepo, reportRepo) {
        this.tenantRepo = tenantRepo;
        this.userRepo = userRepo;
        this.lineRepo = lineRepo;
        this.styleRepo = styleRepo;
        this.materialRepo = materialRepo;
        this.bomRepo = bomRepo;
        this.orderRepo = orderRepo;
        this.logRepo = logRepo;
        this.consumptionRepo = consumptionRepo;
        this.alertRepo = alertRepo;
        this.approvalRepo = approvalRepo;
        this.aiConfigRepo = aiConfigRepo;
        this.chatSessionRepo = chatSessionRepo;
        this.chatMessageRepo = chatMessageRepo;
        this.reportRepo = reportRepo;
    }
    async onModuleInit() {
        const existingTenants = await this.tenantRepo.count();
        if (existingTenants === 0) {
            await this.seedInitialDemo();
        }
    }
    async seedInitialDemo() {
        this.logger.log('Seeding FactoryMind AI demo apparel manufacturing tenant...');
        const tenant = await this.tenantRepo.save(this.tenantRepo.create({
            code: 'aurora-apparel',
            name: 'Aurora Apparel & Textiles Pvt. Ltd.',
            industry: 'Apparel & Garment Manufacturing',
            location: 'Tiruppur Apparel Park — Unit 4',
            isDemoTenant: true,
        }));
        const passwordHash = await bcrypt.hash('FactoryMind@2026', 10);
        const demoUsers = [
            {
                email: 'owner@factorymind.ai',
                name: 'Rajeshwari Menon',
                role: role_enum_1.UserRole.OWNER,
                department: 'Executive Management',
            },
            {
                email: 'production@factorymind.ai',
                name: 'Vikram Deshmukh',
                role: role_enum_1.UserRole.PRODUCTION_MANAGER,
                department: 'Production & IE',
            },
            {
                email: 'inventory@factorymind.ai',
                name: 'Ananya Krishnan',
                role: role_enum_1.UserRole.INVENTORY_MANAGER,
                department: 'Stores & Procurement',
            },
            {
                email: 'supervisor@factorymind.ai',
                name: 'Karthik Selvam',
                role: role_enum_1.UserRole.SUPERVISOR,
                department: 'Sewing Floor B',
            },
            {
                email: 'viewer@factorymind.ai',
                name: 'Meera Nair',
                role: role_enum_1.UserRole.VIEWER,
                department: 'Merchandiser / QA',
            },
        ];
        const savedUsers = [];
        for (const u of demoUsers) {
            savedUsers.push(await this.userRepo.save(this.userRepo.create({
                tenantId: tenant.id,
                email: u.email,
                passwordHash,
                name: u.name,
                role: u.role,
                department: u.department,
                isActive: true,
            })));
        }
        await this.aiConfigRepo.save(this.aiConfigRepo.create({
            tenantId: tenant.id,
            geminiModel: process.env.GEMINI_DEFAULT_MODEL || 'gemini-2.5-flash',
            temperature: 0.2,
            maxTokens: 2048,
            voiceEnabled: true,
            requireHumanApprovalForActions: true,
            autoInsightIntervalMinutes: 15,
            demoModeEnabled: true,
            customSystemInstructions: 'Prioritize export shipment deadlines, fabric lot consistency, and line-balancing SMV bottlenecks.',
        }));
        await this.seedErpDataForTenant(tenant.id, savedUsers[0].id);
        this.logger.log('FactoryMind AI demo seed complete.');
        return tenant;
    }
    async resetDemoErpData(tenantId, ownerUserId) {
        await this.logRepo.delete({ tenantId, isDemo: true });
        await this.consumptionRepo.delete({ tenantId, isDemo: true });
        await this.orderRepo.delete({ tenantId, isDemo: true });
        await this.bomRepo.delete({ tenantId, isDemo: true });
        await this.materialRepo.delete({ tenantId, isDemo: true });
        await this.styleRepo.delete({ tenantId, isDemo: true });
        await this.lineRepo.delete({ tenantId, isDemo: true });
        await this.alertRepo.delete({ tenantId, isDemo: true });
        await this.approvalRepo.delete({ tenantId, aiGenerated: true });
        await this.reportRepo.delete({ tenantId, isDemo: true });
        await this.seedErpDataForTenant(tenantId, ownerUserId);
    }
    async seedErpDataForTenant(tenantId, ownerUserId) {
        const today = new Date();
        const lines = await this.lineRepo.save([
            this.lineRepo.create({
                tenantId,
                code: 'LINE-A',
                name: 'Sewing Line 1 — Bottoms & Chinos',
                department: 'SEWING',
                dailyCapacityUnits: 620,
                operatorCount: 38,
                targetEfficiencyPct: 86,
                currentEfficiencyPct: 89.2,
                supervisorName: 'Suresh Kumar',
                status: 'ACTIVE',
                isDemo: true,
            }),
            this.lineRepo.create({
                tenantId,
                code: 'LINE-B',
                name: 'Sewing Line 2 — Denim & Outerwear',
                department: 'SEWING',
                dailyCapacityUnits: 460,
                operatorCount: 42,
                targetEfficiencyPct: 84,
                currentEfficiencyPct: 66.5,
                supervisorName: 'Karthik Selvam',
                status: 'BOTTLENECK',
                isDemo: true,
            }),
            this.lineRepo.create({
                tenantId,
                code: 'LINE-C',
                name: 'Sewing Line 3 — Knit Polos & Tees',
                department: 'SEWING',
                dailyCapacityUnits: 850,
                operatorCount: 34,
                targetEfficiencyPct: 88,
                currentEfficiencyPct: 91.4,
                supervisorName: 'Priya Dharshini',
                status: 'ACTIVE',
                isDemo: true,
            }),
            this.lineRepo.create({
                tenantId,
                code: 'LINE-D',
                name: 'Automated Cutting & Fusing Bay',
                department: 'CUTTING',
                dailyCapacityUnits: 1900,
                operatorCount: 18,
                targetEfficiencyPct: 90,
                currentEfficiencyPct: 85.0,
                supervisorName: 'M. Aravind',
                status: 'ACTIVE',
                isDemo: true,
            }),
            this.lineRepo.create({
                tenantId,
                code: 'LINE-E',
                name: 'Finishing, Steam Press & QC Bay',
                department: 'FINISHING',
                dailyCapacityUnits: 1500,
                operatorCount: 28,
                targetEfficiencyPct: 88,
                currentEfficiencyPct: 72.8,
                supervisorName: 'Lakshmi Narayanan',
                status: 'BOTTLENECK',
                isDemo: true,
            }),
        ]);
        const lineByCode = Object.fromEntries(lines.map((l) => [l.code, l]));
        const styles = await this.styleRepo.save([
            this.styleRepo.create({
                tenantId,
                styleCode: 'ST-2045',
                name: "Men's Slim Stretch Chino Trouser",
                category: 'Woven Bottoms',
                buyer: 'Zara International',
                smv: 22.5,
                unitFobPrice: 14.8,
                isDemo: true,
            }),
            this.styleRepo.create({
                tenantId,
                styleCode: 'ST-3012',
                name: 'Classic 12oz Selvedge Denim Jacket',
                category: 'Outerwear',
                buyer: 'H&M Studio',
                smv: 34.0,
                unitFobPrice: 24.5,
                isDemo: true,
            }),
            this.styleRepo.create({
                tenantId,
                styleCode: 'ST-1088',
                name: 'Organic Combed Pique Polo Shirt',
                category: 'Knits',
                buyer: 'Uniqlo Global',
                smv: 12.0,
                unitFobPrice: 7.9,
                isDemo: true,
            }),
            this.styleRepo.create({
                tenantId,
                styleCode: 'ST-4020',
                name: "Women's Tailored Linen Blazer",
                category: 'Formal Outerwear',
                buyer: 'Mango Europe',
                smv: 38.5,
                unitFobPrice: 29.0,
                isDemo: true,
            }),
            this.styleRepo.create({
                tenantId,
                styleCode: 'ST-1150',
                name: 'Heavyweight Terry Crewneck Hoodie',
                category: 'Fleece & Knits',
                buyer: 'Gap Inc.',
                smv: 19.0,
                unitFobPrice: 15.2,
                isDemo: true,
            }),
        ]);
        const styleByCode = Object.fromEntries(styles.map((s) => [s.styleCode, s]));
        const materials = await this.materialRepo.save([
            this.materialRepo.create({
                tenantId,
                sku: 'FAB-CHINO-KHA',
                name: '98/2 Cotton Elastane Twill — Khaki (240 GSM)',
                category: 'FABRIC',
                unit: 'meters',
                currentStock: 8400,
                reservedStock: 4100,
                reorderLevel: 3500,
                safetyStock: 1800,
                unitCost: 3.45,
                supplierName: 'Arvind Mills Ltd.',
                leadTimeDays: 10,
                lastMovementDate: addDays(today, -1),
                monthlyAvgConsumption: 9500,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'FAB-DENIM-12OZ',
                name: '12oz Indigo Stretch Denim Twill',
                category: 'FABRIC',
                unit: 'meters',
                currentStock: 1850,
                reservedStock: 1400,
                reorderLevel: 4000,
                safetyStock: 1500,
                unitCost: 4.8,
                supplierName: 'Raymond Denim Co.',
                leadTimeDays: 14,
                lastMovementDate: addDays(today, -1),
                monthlyAvgConsumption: 7200,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'FAB-PIQUE-NVY',
                name: '100% Organic Cotton Pique Knit — Navy (210 GSM)',
                category: 'FABRIC',
                unit: 'kg',
                currentStock: 4200,
                reservedStock: 1950,
                reorderLevel: 1800,
                safetyStock: 900,
                unitCost: 6.1,
                supplierName: 'KPR Mill Tiruppur',
                leadTimeDays: 7,
                lastMovementDate: today,
                monthlyAvgConsumption: 5400,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'FAB-LINEN-OAT',
                name: 'European Flax Linen Blend — Oat',
                category: 'FABRIC',
                unit: 'meters',
                currentStock: 1200,
                reservedStock: 900,
                reorderLevel: 2200,
                safetyStock: 800,
                unitCost: 7.25,
                supplierName: 'Jaya Shree Textiles',
                leadTimeDays: 16,
                lastMovementDate: addDays(today, -3),
                monthlyAvgConsumption: 3200,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'FAB-TERRY-HGR',
                name: '340 GSM French Terry Cotton — Heather Grey',
                category: 'FABRIC',
                unit: 'kg',
                currentStock: 2650,
                reservedStock: 1100,
                reorderLevel: 1600,
                safetyStock: 750,
                unitCost: 5.75,
                supplierName: 'KPR Mill Tiruppur',
                leadTimeDays: 8,
                lastMovementDate: addDays(today, -2),
                monthlyAvgConsumption: 4100,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'ZIP-YKK-5IN',
                name: 'YKK #5 Antique Brass Metal Zipper (5-inch)',
                category: 'ZIPPER',
                unit: 'pcs',
                currentStock: 1450,
                reservedStock: 1200,
                reorderLevel: 4000,
                safetyStock: 1500,
                unitCost: 0.42,
                supplierName: 'YKK India Pvt. Ltd.',
                leadTimeDays: 9,
                lastMovementDate: addDays(today, -1),
                monthlyAvgConsumption: 8500,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'BTN-SHANK-17M',
                name: '17mm Embossed Denim Metal Shank Button',
                category: 'BUTTON',
                unit: 'pcs',
                currentStock: 4200,
                reservedStock: 3600,
                reorderLevel: 12000,
                safetyStock: 5000,
                unitCost: 0.14,
                supplierName: 'Prym Fashion Asia',
                leadTimeDays: 12,
                lastMovementDate: addDays(today, -2),
                monthlyAvgConsumption: 24000,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'BTN-HORN-18L',
                name: 'Natural Horn-Finish 4-Hole Blazer Button (20mm)',
                category: 'BUTTON',
                unit: 'pcs',
                currentStock: 1600,
                reservedStock: 1400,
                reorderLevel: 6000,
                safetyStock: 2000,
                unitCost: 0.28,
                supplierName: 'Prym Fashion Asia',
                leadTimeDays: 11,
                lastMovementDate: addDays(today, -4),
                monthlyAvgConsumption: 10000,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'THR-COATS-40S',
                name: 'Coats Epic Core-Spun Sewing Thread (5000m Cone)',
                category: 'THREAD',
                unit: 'cones',
                currentStock: 920,
                reservedStock: 240,
                reorderLevel: 400,
                safetyStock: 200,
                unitCost: 2.15,
                supplierName: 'Coats Madura Ltd.',
                leadTimeDays: 5,
                lastMovementDate: today,
                monthlyAvgConsumption: 1100,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'LBL-RFID-WVN',
                name: 'Woven Main Care Label + RFID Hangtag Set',
                category: 'LABEL',
                unit: 'pcs',
                currentStock: 28000,
                reservedStock: 9000,
                reorderLevel: 12000,
                safetyStock: 5000,
                unitCost: 0.09,
                supplierName: 'Avery Dennison RBIS',
                leadTimeDays: 6,
                lastMovementDate: today,
                monthlyAvgConsumption: 32000,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'FAB-VELVET-90',
                name: 'Crimson Stretch Velveteen (280 GSM) — Legacy Lot',
                category: 'FABRIC',
                unit: 'meters',
                currentStock: 4250,
                reservedStock: 0,
                reorderLevel: 500,
                safetyStock: 200,
                unitCost: 5.9,
                supplierName: 'Dicitex Fabrics',
                leadTimeDays: 14,
                lastMovementDate: addDays(today, -148),
                monthlyAvgConsumption: 18,
                isDemo: true,
            }),
            this.materialRepo.create({
                tenantId,
                sku: 'TRM-LACE-WHT',
                name: 'Vintage Scalloped Cotton Lace Trim (40mm)',
                category: 'TRIM',
                unit: 'meters',
                currentStock: 18500,
                reservedStock: 0,
                reorderLevel: 2000,
                safetyStock: 800,
                unitCost: 0.65,
                supplierName: 'Surat Trim Exports',
                leadTimeDays: 10,
                lastMovementDate: addDays(today, -116),
                monthlyAvgConsumption: 95,
                isDemo: true,
            }),
        ]);
        const matBySku = Object.fromEntries(materials.map((m) => [m.sku, m]));
        await this.bomRepo.save([
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-2045'].id,
                materialId: matBySku['FAB-CHINO-KHA'].id,
                quantityPerUnit: 1.45,
                wastagePct: 3.5,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-2045'].id,
                materialId: matBySku['ZIP-YKK-5IN'].id,
                quantityPerUnit: 1,
                wastagePct: 1,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-2045'].id,
                materialId: matBySku['THR-COATS-40S'].id,
                quantityPerUnit: 0.04,
                wastagePct: 2,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-2045'].id,
                materialId: matBySku['LBL-RFID-WVN'].id,
                quantityPerUnit: 1,
                wastagePct: 2,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-3012'].id,
                materialId: matBySku['FAB-DENIM-12OZ'].id,
                quantityPerUnit: 1.85,
                wastagePct: 4.5,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-3012'].id,
                materialId: matBySku['BTN-SHANK-17M'].id,
                quantityPerUnit: 8,
                wastagePct: 2,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-3012'].id,
                materialId: matBySku['THR-COATS-40S'].id,
                quantityPerUnit: 0.07,
                wastagePct: 3,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-1088'].id,
                materialId: matBySku['FAB-PIQUE-NVY'].id,
                quantityPerUnit: 0.32,
                wastagePct: 5,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-1088'].id,
                materialId: matBySku['LBL-RFID-WVN'].id,
                quantityPerUnit: 1,
                wastagePct: 1.5,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-4020'].id,
                materialId: matBySku['FAB-LINEN-OAT'].id,
                quantityPerUnit: 2.1,
                wastagePct: 4,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-4020'].id,
                materialId: matBySku['BTN-HORN-18L'].id,
                quantityPerUnit: 6,
                wastagePct: 2,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-1150'].id,
                materialId: matBySku['FAB-TERRY-HGR'].id,
                quantityPerUnit: 0.58,
                wastagePct: 4.5,
                isDemo: true,
            }),
            this.bomRepo.create({
                tenantId,
                styleId: styleByCode['ST-1150'].id,
                materialId: matBySku['THR-COATS-40S'].id,
                quantityPerUnit: 0.05,
                wastagePct: 2,
                isDemo: true,
            }),
        ]);
        const orders = await this.orderRepo.save([
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1041',
                buyer: 'Uniqlo Global',
                styleId: styleByCode['ST-1088'].id,
                lineId: lineByCode['LINE-C'].id,
                plannedQty: 4500,
                completedQty: 4500,
                defectQty: 48,
                reworkQty: 32,
                startDate: formatDate(addDays(today, -11)),
                dueDate: formatDate(addDays(today, -1)),
                status: 'COMPLETED',
                priority: 'MEDIUM',
                currentStage: 'PACKED & DISPATCHED',
                efficiencyPct: 92.4,
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1042',
                buyer: 'Zara International',
                styleId: styleByCode['ST-2045'].id,
                lineId: lineByCode['LINE-A'].id,
                plannedQty: 3200,
                completedQty: 2480,
                defectQty: 38,
                reworkQty: 21,
                startDate: formatDate(addDays(today, -6)),
                dueDate: formatDate(addDays(today, 3)),
                status: 'SEWING',
                priority: 'HIGH',
                currentStage: 'SEWING & IN-LINE QC',
                efficiencyPct: 89.2,
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1043',
                buyer: 'H&M Studio',
                styleId: styleByCode['ST-3012'].id,
                lineId: lineByCode['LINE-B'].id,
                plannedQty: 2200,
                completedQty: 940,
                defectQty: 86,
                reworkQty: 64,
                startDate: formatDate(addDays(today, -8)),
                dueDate: formatDate(addDays(today, 2)),
                status: 'DELAYED',
                priority: 'URGENT',
                currentStage: 'SEWING (POCKET & BARTACK BOTTLENECK)',
                efficiencyPct: 65.4,
                delayReason: '2 bartack machines under unscheduled maintenance + 14% operator absenteeism + low denim roll buffer.',
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1044',
                buyer: 'Mango Europe',
                styleId: styleByCode['ST-4020'].id,
                lineId: lineByCode['LINE-B'].id,
                plannedQty: 1500,
                completedQty: 310,
                defectQty: 29,
                reworkQty: 18,
                startDate: formatDate(addDays(today, -4)),
                dueDate: formatDate(addDays(today, 4)),
                status: 'DELAYED',
                priority: 'HIGH',
                currentStage: 'CUTTING / PRE-SEW BUNDLING',
                efficiencyPct: 68.0,
                delayReason: 'Waiting on Horn Blazer Buttons replenishment & Line B capacity contention.',
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1045',
                buyer: 'Uniqlo Global',
                styleId: styleByCode['ST-1088'].id,
                lineId: lineByCode['LINE-C'].id,
                plannedQty: 5000,
                completedQty: 3420,
                defectQty: 41,
                reworkQty: 25,
                startDate: formatDate(addDays(today, -5)),
                dueDate: formatDate(addDays(today, 5)),
                status: 'SEWING',
                priority: 'HIGH',
                currentStage: 'SEWING',
                efficiencyPct: 91.1,
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1046',
                buyer: 'Gap Inc.',
                styleId: styleByCode['ST-1150'].id,
                lineId: lineByCode['LINE-E'].id,
                plannedQty: 2800,
                completedQty: 2590,
                defectQty: 52,
                reworkQty: 39,
                startDate: formatDate(addDays(today, -9)),
                dueDate: formatDate(addDays(today, 1)),
                status: 'FINISHING',
                priority: 'URGENT',
                currentStage: 'STEAM PRESS & FINAL AQL 2.5 QC',
                efficiencyPct: 73.5,
                delayReason: 'Steam press bottleneck in Finishing Bay slowing packing release.',
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1047',
                buyer: 'Zara International',
                styleId: styleByCode['ST-2045'].id,
                lineId: lineByCode['LINE-D'].id,
                plannedQty: 3600,
                completedQty: 620,
                defectQty: 9,
                reworkQty: 5,
                startDate: formatDate(addDays(today, -2)),
                dueDate: formatDate(addDays(today, 8)),
                status: 'CUTTING',
                priority: 'MEDIUM',
                currentStage: 'SPREADING & AUTO-CUTTING',
                efficiencyPct: 85.0,
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1048',
                buyer: 'H&M Studio',
                styleId: styleByCode['ST-3012'].id,
                lineId: lineByCode['LINE-B'].id,
                plannedQty: 1800,
                completedQty: 0,
                defectQty: 0,
                reworkQty: 0,
                startDate: formatDate(addDays(today, 1)),
                dueDate: formatDate(addDays(today, 10)),
                status: 'PLANNED',
                priority: 'MEDIUM',
                currentStage: 'MATERIAL ALLOCATION',
                efficiencyPct: 0,
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1049',
                buyer: 'Gap Inc.',
                styleId: styleByCode['ST-1150'].id,
                lineId: lineByCode['LINE-C'].id,
                plannedQty: 2400,
                completedQty: 2400,
                defectQty: 22,
                reworkQty: 14,
                startDate: formatDate(addDays(today, -14)),
                dueDate: formatDate(addDays(today, -3)),
                status: 'COMPLETED',
                priority: 'LOW',
                currentStage: 'SHIPPED',
                efficiencyPct: 90.8,
                isDemo: true,
            }),
            this.orderRepo.create({
                tenantId,
                orderNumber: 'PO-2026-1050',
                buyer: 'Mango Europe',
                styleId: styleByCode['ST-4020'].id,
                lineId: lineByCode['LINE-A'].id,
                plannedQty: 1200,
                completedQty: 180,
                defectQty: 6,
                reworkQty: 4,
                startDate: formatDate(addDays(today, -1)),
                dueDate: formatDate(addDays(today, 9)),
                status: 'ON_HOLD',
                priority: 'MEDIUM',
                currentStage: 'HOLD — AWAITING LINEN FABRIC LOT',
                efficiencyPct: 76.0,
                delayReason: 'Linen shade variation rejected in shrinkage test; replacement lot pending.',
                isDemo: true,
            }),
        ]);
        const orderByNum = Object.fromEntries(orders.map((o) => [o.orderNumber, o]));
        const logEntries = [];
        for (let offset = -6; offset <= 0; offset++) {
            const dStr = formatDate(addDays(today, offset));
            const efficiencyDrift = offset >= -2 ? -8 : 0;
            logEntries.push({
                tenantId,
                orderId: orderByNum['PO-2026-1042'].id,
                lineId: lineByCode['LINE-A'].id,
                logDate: dStr,
                shift: 'SHIFT_A',
                plannedOutput: 580,
                actualOutput: 525 + ((offset + 6) % 3) * 18,
                targetEfficiencyPct: 86,
                actualEfficiencyPct: 88.5 + (offset % 2),
                manpowerCount: 38,
                workingMinutes: 480,
                downtimeMinutes: 12,
                bottleneckStation: null,
                defectCount: 6,
                notes: 'Smooth waistband attachment flow.',
                isDemo: true,
            }, {
                tenantId,
                orderId: orderByNum['PO-2026-1043'].id,
                lineId: lineByCode['LINE-B'].id,
                logDate: dStr,
                shift: 'SHIFT_A',
                plannedOutput: 440,
                actualOutput: offset >= -2 ? 275 : 345,
                targetEfficiencyPct: 84,
                actualEfficiencyPct: 74 + efficiencyDrift,
                manpowerCount: offset >= -2 ? 36 : 41,
                workingMinutes: 480,
                downtimeMinutes: offset >= -2 ? 78 : 28,
                bottleneckStation: 'Pocket Setter & Bartack Station #4',
                defectCount: offset >= -2 ? 19 : 10,
                notes: offset >= -2
                    ? 'Bartack servo fault + 6 operators absent; WIP piling before sleeve attach.'
                    : 'Normal denim run.',
                isDemo: true,
            }, {
                tenantId,
                orderId: orderByNum['PO-2026-1045'].id,
                lineId: lineByCode['LINE-C'].id,
                logDate: dStr,
                shift: 'SHIFT_A',
                plannedOutput: 800,
                actualOutput: 755 + (offset % 2) * 20,
                targetEfficiencyPct: 88,
                actualEfficiencyPct: 91.2,
                manpowerCount: 34,
                workingMinutes: 480,
                downtimeMinutes: 8,
                bottleneckStation: null,
                defectCount: 7,
                notes: 'Placket automation running above target SMV.',
                isDemo: true,
            }, {
                tenantId,
                orderId: orderByNum['PO-2026-1046'].id,
                lineId: lineByCode['LINE-E'].id,
                logDate: dStr,
                shift: 'SHIFT_A',
                plannedOutput: 680,
                actualOutput: offset >= -2 ? 495 : 590,
                targetEfficiencyPct: 88,
                actualEfficiencyPct: 81 + efficiencyDrift,
                manpowerCount: 28,
                workingMinutes: 480,
                downtimeMinutes: offset >= -2 ? 52 : 18,
                bottleneckStation: 'Vacuum Steam Press Table #2',
                defectCount: 11,
                notes: 'Boiler pressure fluctuation slowed finishing throughput.',
                isDemo: true,
            });
        }
        await this.logRepo.save(logEntries.map((e) => this.logRepo.create(e)));
        await this.consumptionRepo.save([
            this.consumptionRepo.create({
                tenantId,
                orderId: orderByNum['PO-2026-1042'].id,
                materialId: matBySku['FAB-CHINO-KHA'].id,
                plannedQty: 3600,
                actualQty: 3715,
                recordedDate: formatDate(addDays(today, -1)),
                isDemo: true,
            }),
            this.consumptionRepo.create({
                tenantId,
                orderId: orderByNum['PO-2026-1043'].id,
                materialId: matBySku['FAB-DENIM-12OZ'].id,
                plannedQty: 1750,
                actualQty: 1920,
                recordedDate: formatDate(today),
                isDemo: true,
            }),
            this.consumptionRepo.create({
                tenantId,
                orderId: orderByNum['PO-2026-1045'].id,
                materialId: matBySku['FAB-PIQUE-NVY'].id,
                plannedQty: 1100,
                actualQty: 1085,
                recordedDate: formatDate(today),
                isDemo: true,
            }),
            this.consumptionRepo.create({
                tenantId,
                orderId: orderByNum['PO-2026-1046'].id,
                materialId: matBySku['FAB-TERRY-HGR'].id,
                plannedQty: 1510,
                actualQty: 1595,
                recordedDate: formatDate(addDays(today, -1)),
                isDemo: true,
            }),
        ]);
        await this.alertRepo.save([
            this.alertRepo.create({
                tenantId,
                type: 'MATERIAL_SHORTAGE',
                severity: 'CRITICAL',
                title: 'Critical Shortage: YKK #5 Brass Zippers (ZIP-YKK-5IN)',
                description: 'Only 250 unreserved pcs available vs 4,356 pcs needed across open & planned orders (PO-2026-1042, PO-2026-1047).',
                reasoning: 'Current physical stock is 1,450 pcs with 1,200 reserved. Open chino orders require 4,356 pcs including 1% wastage.',
                recommendation: 'Issue expedited PO for 6,000 pcs to YKK India Pvt. Ltd. (9-day lead time) or request air freight split shipment.',
                status: 'OPEN',
                relatedEntityType: 'RawMaterial',
                relatedEntityId: matBySku['ZIP-YKK-5IN'].id,
                isPrediction: false,
                isDemo: true,
            }),
            this.alertRepo.create({
                tenantId,
                type: 'BOTTLENECK',
                severity: 'CRITICAL',
                title: 'Sewing Line 2 (LINE-B) Bottleneck & Efficiency Drop to 66.5%',
                description: 'PO-2026-1043 (H&M Denim Jacket) dropped from 84% target to 66.5% efficiency over the past 72 hours.',
                reasoning: '2 bartack machines experienced 78 min/day downtime and 6 skilled operators were absent, creating a 340-piece WIP pile-up.',
                recommendation: 'Cross-train 3 multi-skill operators from Line C for 48 hours and schedule preventive servo calibration after Shift A.',
                status: 'OPEN',
                relatedEntityType: 'ProductionLine',
                relatedEntityId: lineByCode['LINE-B'].id,
                isPrediction: false,
                isDemo: true,
            }),
            this.alertRepo.create({
                tenantId,
                type: 'DELIVERY_RISK',
                severity: 'HIGH',
                title: 'Predicted Late Delivery: PO-2026-1043 (H&M Studio)',
                description: '1,260 units remaining with 2 days to ship date; current Line B run rate of 275 units/day indicates ~2.6 days delay.',
                reasoning: 'Predictive projection based on 3-day moving output average (275 pcs/day) vs required daily run rate (630 pcs/day).',
                recommendation: 'Approve 2-hour overtime shift on Line B + shift 450 units to Line A finishing capacity.',
                status: 'OPEN',
                relatedEntityType: 'ProductionOrder',
                relatedEntityId: orderByNum['PO-2026-1043'].id,
                isPrediction: true,
                isDemo: true,
            }),
            this.alertRepo.create({
                tenantId,
                type: 'MATERIAL_SHORTAGE',
                severity: 'HIGH',
                title: '12oz Indigo Denim Stock Below Safety Buffer (FAB-DENIM-12OZ)',
                description: 'Net available stock is 450 meters while pending H&M orders (1043 & 1048) require ~5,790 meters.',
                reasoning: 'Physical 1,850m - Reserved 1,400m = 450m free. Lead time from Raymond Denim Co. is 14 days.',
                recommendation: 'Raise replenishment PO for 6,500 meters immediately and confirm partial container dispatch.',
                status: 'OPEN',
                relatedEntityType: 'RawMaterial',
                relatedEntityId: matBySku['FAB-DENIM-12OZ'].id,
                isPrediction: false,
                isDemo: true,
            }),
            this.alertRepo.create({
                tenantId,
                type: 'SLOW_MOVING_STOCK',
                severity: 'MEDIUM',
                title: 'Slow-Moving Capital Alert: Crimson Velveteen & Cotton Lace',
                description: '$37,100 tied up in 4,250m Crimson Velveteen (148 days idle) and 18,500m Lace Trim (116 days idle).',
                reasoning: 'Monthly consumption rate is < 2% of on-hand stock for over 110 days.',
                recommendation: 'Offer dead-stock discount lot to domestic jobbers or pitch capsule holiday collection to Mango buyers.',
                status: 'OPEN',
                relatedEntityType: 'RawMaterial',
                relatedEntityId: matBySku['FAB-VELVET-90'].id,
                isPrediction: false,
                isDemo: true,
            }),
        ]);
        await this.approvalRepo.save([
            this.approvalRepo.create({
                tenantId,
                actionType: 'MATERIAL_REPLENISHMENT',
                title: 'Approve Expedited PO: 6,000 pcs YKK #5 Brass Zippers',
                description: 'AI recommends urgent procurement of 6,000 pcs ZIP-YKK-5IN ($2,520) from YKK India Pvt. Ltd. to unblock PO-2026-1042 and PO-2026-1047.',
                reasoning: 'Available unreserved stock (250 pcs) covers less than 1 day of sewing consumption; net BOM shortfall is 4,106 pcs.',
                payload: {
                    sku: 'ZIP-YKK-5IN',
                    quantity: 6000,
                    estimatedCostUsd: 2520,
                    supplier: 'YKK India Pvt. Ltd.',
                },
                requestedBy: 'FactoryMind AI Copilot',
                aiGenerated: true,
                status: 'PENDING',
            }),
            this.approvalRepo.create({
                tenantId,
                actionType: 'OVERTIME_APPROVAL',
                title: 'Approve 2-Hour Overtime Shift on Sewing Line 2 (LINE-B)',
                description: 'Authorize 2 hours/day overtime for 36 operators on Line B for the next 3 days to recover 380 units on delayed PO-2026-1043.',
                reasoning: 'Without overtime, PO-2026-1043 will miss H&M vessel cut-off by ~2.6 days, risking air-freight penalty (~$4,800).',
                payload: {
                    lineCode: 'LINE-B',
                    orderNumber: 'PO-2026-1043',
                    overtimeHoursPerDay: 2,
                    days: 3,
                },
                requestedBy: 'FactoryMind AI Copilot',
                aiGenerated: true,
                status: 'PENDING',
            }),
        ]);
        const sampleSession = await this.chatSessionRepo.save(this.chatSessionRepo.create({
            tenantId,
            userId: ownerUserId,
            title: 'Daily Floor Briefing & Delay Triage',
        }));
        await this.chatMessageRepo.save([
            this.chatMessageRepo.create({
                tenantId,
                sessionId: sampleSession.id,
                role: 'user',
                content: "What is today's production status and which orders need attention?",
            }),
            this.chatMessageRepo.create({
                tenantId,
                sessionId: sampleSession.id,
                role: 'assistant',
                content: "**Today's Production Briefing (Actuals)**\n\n- **Active Output**: Sewing Lines A, B, C & Finishing Bay E logged **2,050 units** against **2,500 planned** (82.0% plan attainment).\n- **Top Performer**: **LINE-C** (Knit Polos) is running at **91.2% efficiency**.\n- **Critical Bottleneck**: **LINE-B** (Denim & Outerwear) dropped to **66.5% efficiency** due to 78 minutes of bartack machine downtime and 6 operator absences.\n- **Delayed Orders**: **PO-2026-1043** (H&M Denim Jacket, 940/2,200 done) and **PO-2026-1044** (Mango Linen Blazer, 310/1,500 done) are officially delayed.\n\n**Recommended Next Steps**\n1. Review the pending **2-hour Line B overtime approval** in the Alerts & Approvals queue.\n2. Approve urgent **YKK Brass Zipper** replenishment (net BOM deficit of 4,106 pcs).",
                toolCalls: [
                    { name: 'get_dashboard_kpis', summary: 'Retrieved 10 production orders and today logs' },
                    { name: 'get_production_orders', args: { status: 'DELAYED' }, summary: 'Found 2 delayed orders' },
                ],
                sources: [
                    { module: 'Production Logs', label: "Today's Shift A Logs", recordCount: 4, dataType: 'ACTUAL' },
                    { module: 'Production Orders', label: 'Active & Delayed POs', recordCount: 10, dataType: 'ACTUAL' },
                ],
                engineMode: 'Seeded Demo Briefing',
            }),
        ]);
        await this.reportRepo.save(this.reportRepo.create({
            tenantId,
            reportType: 'EXECUTIVE_SUMMARY',
            title: `Executive Manufacturing Briefing — ${formatDate(today)}`,
            summary: 'Overall plant efficiency stands at 81.0% across 5 active bays. 2 orders are delayed (PO-2026-1043, PO-2026-1044) and 4 raw materials are in net BOM deficit.',
            contentJson: {
                generatedAt: new Date().toISOString(),
                highlights: [
                    'Line C (Knits) leading at 91.4% efficiency on Uniqlo Polo orders.',
                    'Line B (Denim) bottlenecked at 66.5% efficiency due to bartack servo downtime.',
                    'YKK #5 Brass Zippers and 12oz Indigo Denim require immediate PO release.',
                ],
                kpis: {
                    totalOrders: 10,
                    completedOrders: 2,
                    delayedOrders: 2,
                    avgEfficiencyPct: 81.0,
                },
                dataType: 'ACTUAL_AND_PREDICTION',
            },
            generatedBy: 'System Demo Seeder',
            status: 'COMPLETED',
            engineMode: 'Deterministic ERP Snapshot',
            isDemo: true,
        }));
    }
};
exports.SeedService = SeedService;
exports.SeedService = SeedService = SeedService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Tenant)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.ProductionLine)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.GarmentStyle)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.RawMaterial)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.BomItem)),
    __param(6, (0, typeorm_1.InjectRepository)(entities_1.ProductionOrder)),
    __param(7, (0, typeorm_1.InjectRepository)(entities_1.DailyProductionLog)),
    __param(8, (0, typeorm_1.InjectRepository)(entities_1.MaterialConsumption)),
    __param(9, (0, typeorm_1.InjectRepository)(entities_1.Alert)),
    __param(10, (0, typeorm_1.InjectRepository)(entities_1.ApprovalAction)),
    __param(11, (0, typeorm_1.InjectRepository)(entities_1.AiConfig)),
    __param(12, (0, typeorm_1.InjectRepository)(entities_1.ChatSession)),
    __param(13, (0, typeorm_1.InjectRepository)(entities_1.ChatMessage)),
    __param(14, (0, typeorm_1.InjectRepository)(entities_1.AiReport)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], SeedService);
//# sourceMappingURL=seed.service.js.map