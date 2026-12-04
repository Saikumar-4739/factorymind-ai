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
exports.IntelligenceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const production_service_1 = require("../production/production.service");
const inventory_service_1 = require("../inventory/inventory.service");
const audit_service_1 = require("../audit/audit.service");
let IntelligenceService = class IntelligenceService {
    alertRepo;
    approvalRepo;
    orderRepo;
    lineRepo;
    logRepo;
    tenantRepo;
    materialRepo;
    productionService;
    inventoryService;
    auditService;
    constructor(alertRepo, approvalRepo, orderRepo, lineRepo, logRepo, tenantRepo, materialRepo, productionService, inventoryService, auditService) {
        this.alertRepo = alertRepo;
        this.approvalRepo = approvalRepo;
        this.orderRepo = orderRepo;
        this.lineRepo = lineRepo;
        this.logRepo = logRepo;
        this.tenantRepo = tenantRepo;
        this.materialRepo = materialRepo;
        this.productionService = productionService;
        this.inventoryService = inventoryService;
        this.auditService = auditService;
    }
    async getDashboardSummary(tenantId) {
        const [tenant, orders, prodIntel, materials, shortages, alerts, approvals] = await Promise.all([
            this.tenantRepo.findOne({ where: { id: tenantId } }),
            this.productionService.getOrders(tenantId),
            this.productionService.getProductionIntelligence(tenantId),
            this.inventoryService.getMaterials(tenantId),
            this.inventoryService.getShortageAnalysis(tenantId),
            this.alertRepo.find({ where: { tenantId }, order: { createdAt: 'DESC' } }),
            this.approvalRepo.find({
                where: { tenantId, status: 'PENDING' },
                order: { createdAt: 'DESC' },
            }),
        ]);
        const totalOrders = orders.length;
        const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
        const delayedOrders = orders.filter((o) => o.status === 'DELAYED' || o.isPastDue).length;
        const inProgressOrders = orders.filter((o) => ['CUTTING', 'SEWING', 'WASHING', 'FINISHING', 'QC'].includes(o.status)).length;
        const healthyMaterials = materials.filter((m) => m.stockHealth === 'HEALTHY' || m.stockHealth === 'EXCESS').length;
        const inventoryAvailabilityPct = materials.length > 0
            ? Math.round((healthyMaterials / materials.length) * 1000) / 10
            : 100;
        const activeLines = prodIntel.linePerformance;
        const avgEfficiencyPct = activeLines.length > 0
            ? Math.round((activeLines.reduce((s, l) => s + l.currentEfficiencyPct, 0) /
                activeLines.length) *
                10) / 10
            : 0;
        const statusCounts = {};
        for (const o of orders) {
            statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
        }
        const orderStatusBreakdown = Object.entries(statusCounts).map(([status, count]) => ({
            status,
            count,
        }));
        const openAlerts = alerts.filter((a) => a.status === 'OPEN');
        const aiInsights = [
            {
                id: 'ins-1',
                type: 'ACTUAL',
                severity: delayedOrders > 0 ? 'CRITICAL' : 'INFO',
                title: `${delayedOrders} Delayed Order(s) & ${shortages.shortageCount} Raw Material Shortages`,
                detail: `Actual ERP check shows ${shortages.shortageCount} materials in net BOM deficit totaling $${shortages.totalEstimatedReplenishmentUsd.toLocaleString()} replenishment value.`,
                actionLabel: 'Inspect Shortages',
                targetModule: 'shortages',
            },
            {
                id: 'ins-2',
                type: 'ACTUAL',
                severity: 'HIGH',
                title: 'Line B (Denim & Outerwear) Operating 17.5% Below Target',
                detail: `Current efficiency is ${activeLines.find((l) => l.code === 'LINE-B')?.currentEfficiencyPct ?? 66.5}% vs 84% target due to bartack downtime & absenteeism.`,
                actionLabel: 'View Bottlenecks',
                targetModule: 'bottlenecks',
            },
            {
                id: 'ins-3',
                type: 'PREDICTION',
                severity: 'HIGH',
                title: 'Predicted Vessel Cut-off Risk on PO-2026-1043 (H&M)',
                detail: 'At the 3-day moving run rate of 275 pcs/day, completion is projected 2.6 days past due unless overtime/reallocation is approved.',
                actionLabel: 'Open Predictive Insights',
                targetModule: 'predictions',
            },
        ];
        return {
            isDemoData: tenant?.isDemoTenant ?? true,
            tenantName: tenant?.name || 'FactoryMind Plant',
            kpis: {
                totalOrders,
                inProgressOrders,
                completedOrders,
                delayedOrders,
                inventoryAvailabilityPct,
                materialShortageAlerts: shortages.shortageCount,
                overallEfficiencyPct: avgEfficiencyPct,
                openAlertsCount: openAlerts.length,
                pendingApprovalsCount: approvals.length,
            },
            todayProduction: prodIntel.todaySummary,
            dailyTrend: prodIntel.dailyTrend,
            linePerformance: prodIntel.linePerformance,
            orderStatusBreakdown,
            aiInsights,
            recentAlerts: openAlerts.slice(0, 5),
            pendingApprovals: approvals.slice(0, 4),
        };
    }
    async getBottlenecks(tenantId) {
        const [lines, logs, orders] = await Promise.all([
            this.lineRepo.find({ where: { tenantId }, order: { code: 'ASC' } }),
            this.logRepo.find({ where: { tenantId }, order: { logDate: 'DESC' } }),
            this.orderRepo.find({ where: { tenantId } }),
        ]);
        const bottlenecks = lines.map((line) => {
            const lineLogs = logs.filter((l) => l.lineId === line.id);
            const recentLogs = lineLogs.slice(0, 5);
            const avgDowntimeMin = recentLogs.length > 0
                ? Math.round(recentLogs.reduce((s, l) => s + l.downtimeMinutes, 0) / recentLogs.length)
                : 0;
            const avgDefects = recentLogs.length > 0
                ? Math.round(recentLogs.reduce((s, l) => s + l.defectCount, 0) / recentLogs.length)
                : 0;
            const stationCounts = {};
            for (const l of recentLogs) {
                if (l.bottleneckStation) {
                    stationCounts[l.bottleneckStation] =
                        (stationCounts[l.bottleneckStation] || 0) + 1;
                }
            }
            const primaryStation = Object.entries(stationCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
                (line.currentEfficiencyPct < line.targetEfficiencyPct - 10
                    ? 'In-Line Balancing Station'
                    : 'None Detected');
            const assignedOrders = orders.filter((o) => o.lineId === line.id && o.status !== 'COMPLETED');
            const remainingWip = assignedOrders.reduce((s, o) => s + Math.max(0, o.plannedQty - o.completedQty), 0);
            const wipDaysBacklog = line.dailyCapacityUnits > 0
                ? Math.round((remainingWip / line.dailyCapacityUnits) * 10) / 10
                : 0;
            const efficiencyGap = Math.round((line.targetEfficiencyPct - line.currentEfficiencyPct) * 10) / 10;
            const bottleneckScore = Math.min(100, Math.max(0, Math.round(Math.max(0, efficiencyGap) * 2.4 +
                avgDowntimeMin * 0.45 +
                wipDaysBacklog * 4.5)));
            let severity = 'NORMAL';
            if (bottleneckScore >= 55 || line.status === 'BOTTLENECK')
                severity = 'CRITICAL';
            else if (bottleneckScore >= 30)
                severity = 'MODERATE';
            const recommendation = severity === 'CRITICAL'
                ? `Rebalance ${primaryStation}; shift 3 multi-skilled operators and schedule preventive maintenance after Shift A.`
                : severity === 'MODERATE'
                    ? 'Monitor hourly WIP buffer and verify bundle feeding cadence.'
                    : 'Operating within target SMV tolerance.';
            return {
                lineId: line.id,
                lineCode: line.code,
                lineName: line.name,
                department: line.department,
                supervisorName: line.supervisorName,
                targetEfficiencyPct: line.targetEfficiencyPct,
                currentEfficiencyPct: line.currentEfficiencyPct,
                efficiencyGap,
                avgDowntimeMin,
                avgDefectsPerShift: avgDefects,
                remainingWip,
                wipDaysBacklog,
                primaryStation,
                bottleneckScore,
                severity,
                recommendation,
                activeOrderNumbers: assignedOrders.map((o) => o.orderNumber),
            };
        });
        return {
            bottleneckCount: bottlenecks.filter((b) => b.severity !== 'NORMAL').length,
            criticalBays: bottlenecks.filter((b) => b.severity === 'CRITICAL'),
            allLines: bottlenecks.sort((a, b) => b.bottleneckScore - a.bottleneckScore),
        };
    }
    async getPredictiveInsights(tenantId) {
        const [orders, lines, logs, shortages, materials] = await Promise.all([
            this.productionService.getOrders(tenantId, { status: 'PENDING' }),
            this.lineRepo.find({ where: { tenantId } }),
            this.logRepo.find({ where: { tenantId }, order: { logDate: 'DESC' } }),
            this.inventoryService.getShortageAnalysis(tenantId),
            this.inventoryService.getMaterials(tenantId),
        ]);
        const lineMap = new Map(lines.map((l) => [l.id, l]));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const shortageByOrder = new Map();
        for (const sh of shortages.shortages) {
            if (!sh.hasShortage)
                continue;
            for (const ao of sh.affectedOrders) {
                const list = shortageByOrder.get(ao.orderNumber) || [];
                list.push(`${sh.sku} (deficit ${sh.netShortage} ${sh.unit})`);
                shortageByOrder.set(ao.orderNumber, list);
            }
        }
        const deliveryRiskPredictions = orders.map((order) => {
            const due = new Date(order.dueDate);
            const daysUntilDue = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            const line = order.lineId ? lineMap.get(order.lineId) : undefined;
            const recentLineLogs = logs
                .filter((l) => l.lineId === order.lineId)
                .slice(0, 3);
            const avgDailyOutput = recentLineLogs.length > 0
                ? Math.round(recentLineLogs.reduce((s, l) => s + l.actualOutput, 0) /
                    recentLineLogs.length)
                : Math.round((line?.dailyCapacityUnits || 450) * 0.8);
            const projectedDaysNeeded = avgDailyOutput > 0
                ? Math.round((order.remainingQty / avgDailyOutput) * 10) / 10
                : 99;
            const projectedDelayDays = Math.round((projectedDaysNeeded - Math.max(0.5, daysUntilDue)) * 10) / 10;
            const missingMaterials = shortageByOrder.get(order.orderNumber) || [];
            let riskScore = 15;
            if (order.status === 'DELAYED')
                riskScore += 45;
            if (order.status === 'ON_HOLD')
                riskScore += 40;
            if (projectedDelayDays > 0)
                riskScore += Math.min(35, projectedDelayDays * 12);
            if (missingMaterials.length > 0)
                riskScore += 20;
            if ((line?.currentEfficiencyPct || 85) < 75)
                riskScore += 15;
            riskScore = Math.min(98, Math.max(5, Math.round(riskScore)));
            const riskLevel = riskScore >= 75
                ? 'CRITICAL'
                : riskScore >= 55
                    ? 'HIGH'
                    : riskScore >= 35
                        ? 'MEDIUM'
                        : 'LOW';
            const reasons = [];
            if (projectedDelayDays > 0) {
                reasons.push(`Projected ${projectedDaysNeeded}d needed vs ${daysUntilDue}d remaining at ${avgDailyOutput} pcs/day run rate`);
            }
            if (missingMaterials.length > 0) {
                reasons.push(`Material shortage: ${missingMaterials.join(', ')}`);
            }
            if (order.delayReason) {
                reasons.push(order.delayReason);
            }
            if (reasons.length === 0) {
                reasons.push('Current run rate & material buffer support on-time dispatch.');
            }
            return {
                dataType: 'PREDICTION',
                orderId: order.id,
                orderNumber: order.orderNumber,
                buyer: order.buyer,
                styleCode: order.styleCode,
                styleName: order.styleName,
                dueDate: order.dueDate,
                daysUntilDue,
                remainingQty: order.remainingQty,
                avgDailyOutput,
                projectedDaysNeeded,
                projectedDelayDays: Math.max(0, projectedDelayDays),
                riskScore,
                riskLevel,
                missingMaterials,
                reasoning: reasons.join(' | '),
            };
        });
        const stockoutPredictions = materials
            .filter((m) => m.monthlyAvgConsumption > 0 && !m.isSlowMoving)
            .map((m) => ({
            dataType: 'PREDICTION',
            sku: m.sku,
            name: m.name,
            availableStock: m.availableStock,
            unit: m.unit,
            dailyBurnRate: Math.round((m.monthlyAvgConsumption / 30) * 10) / 10,
            estimatedDaysUntilStockout: m.daysOfCover,
            leadTimeDays: m.leadTimeDays,
            stockoutBeforeReplenishment: m.daysOfCover < m.leadTimeDays,
        }))
            .sort((a, b) => a.estimatedDaysUntilStockout - b.estimatedDaysUntilStockout)
            .slice(0, 8);
        return {
            disclaimer: 'Forecasted metrics below are labeled PREDICTION and computed from 3-day moving run rates, BOM demand, and supplier lead times.',
            atRiskOrders: deliveryRiskPredictions
                .filter((r) => r.riskLevel === 'CRITICAL' || r.riskLevel === 'HIGH')
                .sort((a, b) => b.riskScore - a.riskScore),
            allOrderPredictions: deliveryRiskPredictions.sort((a, b) => b.riskScore - a.riskScore),
            stockoutPredictions,
        };
    }
    async getAlerts(tenantId, status) {
        const where = { tenantId };
        if (status && status !== 'ALL') {
            where.status = status;
        }
        return this.alertRepo.find({
            where: where,
            order: { createdAt: 'DESC' },
        });
    }
    async updateAlertStatus(actor, id, status) {
        const alert = await this.alertRepo.findOne({ where: { id, tenantId: actor.tenantId } });
        if (!alert)
            throw new common_1.NotFoundException('Alert not found');
        alert.status = status;
        alert.acknowledgedBy = actor.email;
        const saved = await this.alertRepo.save(alert);
        await this.auditService.log({
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            userRole: actor.role,
            action: `ALERT_${status}`,
            resource: 'Alert',
            resourceId: alert.id,
            metadata: { title: alert.title },
        });
        return saved;
    }
    async getApprovals(tenantId) {
        return this.approvalRepo.find({
            where: { tenantId },
            order: { createdAt: 'DESC' },
        });
    }
    async createApprovalRequest(input) {
        return this.approvalRepo.save(this.approvalRepo.create({
            tenantId: input.tenantId,
            actionType: input.actionType,
            title: input.title,
            description: input.description,
            reasoning: input.reasoning,
            payload: input.payload || null,
            requestedBy: input.requestedBy,
            aiGenerated: input.aiGenerated ?? true,
            status: 'PENDING',
        }));
    }
    async decideApproval(actor, id, decision, reviewNote) {
        const action = await this.approvalRepo.findOne({
            where: { id, tenantId: actor.tenantId },
        });
        if (!action)
            throw new common_1.NotFoundException('Approval action not found');
        if (action.status !== 'PENDING') {
            throw new common_1.BadRequestException(`Action has already been ${action.status}.`);
        }
        action.status = decision;
        action.reviewedBy = actor.email;
        action.reviewNote = reviewNote || null;
        action.reviewedAt = new Date();
        if (decision === 'APPROVED' && action.payload) {
            if (action.actionType === 'MATERIAL_REPLENISHMENT' &&
                typeof action.payload.sku === 'string' &&
                typeof action.payload.quantity === 'number') {
                const mat = await this.materialRepo.findOne({
                    where: { tenantId: actor.tenantId, sku: action.payload.sku },
                });
                if (mat) {
                    mat.currentStock = Math.round((mat.currentStock + action.payload.quantity) * 100) / 100;
                    mat.lastMovementDate = new Date();
                    await this.materialRepo.save(mat);
                }
            }
        }
        const saved = await this.approvalRepo.save(action);
        await this.auditService.log({
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            userRole: actor.role,
            action: `APPROVAL_${decision}`,
            resource: 'ApprovalAction',
            resourceId: saved.id,
            metadata: { title: saved.title, actionType: saved.actionType, reviewNote },
        });
        return saved;
    }
};
exports.IntelligenceService = IntelligenceService;
exports.IntelligenceService = IntelligenceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Alert)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.ApprovalAction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.ProductionOrder)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.ProductionLine)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.DailyProductionLog)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.Tenant)),
    __param(6, (0, typeorm_1.InjectRepository)(entities_1.RawMaterial)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        production_service_1.ProductionService,
        inventory_service_1.InventoryService,
        audit_service_1.AuditService])
], IntelligenceService);
//# sourceMappingURL=intelligence.service.js.map