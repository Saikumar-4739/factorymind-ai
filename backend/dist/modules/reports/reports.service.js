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
var ReportsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = exports.REPORT_QUEUE_NAME = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bullmq_1 = require("@nestjs/bullmq");
const bullmq_2 = require("bullmq");
const entities_1 = require("../../database/entities");
const production_service_1 = require("../production/production.service");
const inventory_service_1 = require("../inventory/inventory.service");
const intelligence_service_1 = require("../intelligence/intelligence.service");
const gemini_service_1 = require("../ai/gemini.service");
const audit_service_1 = require("../audit/audit.service");
exports.REPORT_QUEUE_NAME = 'factorymind-reports';
let ReportsService = ReportsService_1 = class ReportsService {
    reportRepo;
    productionService;
    inventoryService;
    intelligenceService;
    geminiService;
    auditService;
    reportQueue;
    logger = new common_1.Logger(ReportsService_1.name);
    constructor(reportRepo, productionService, inventoryService, intelligenceService, geminiService, auditService, reportQueue) {
        this.reportRepo = reportRepo;
        this.productionService = productionService;
        this.inventoryService = inventoryService;
        this.intelligenceService = intelligenceService;
        this.geminiService = geminiService;
        this.auditService = auditService;
        this.reportQueue = reportQueue;
    }
    async listReports(tenantId) {
        return this.reportRepo.find({
            where: { tenantId },
            order: { createdAt: 'DESC' },
        });
    }
    async getReport(tenantId, id) {
        const r = await this.reportRepo.findOne({ where: { id, tenantId } });
        if (!r)
            throw new common_1.NotFoundException('Report not found');
        return r;
    }
    async requestReport(actor, reportType) {
        const titleMap = {
            DAILY_PRODUCTION: 'Daily Production Summary Report',
            INVENTORY_STATUS: 'Inventory Status & Valuation Report',
            PRODUCTION_EFFICIENCY: 'Production Efficiency & Line OEE Report',
            PENDING_ORDERS: 'Pending & At-Risk Orders Report',
            MATERIAL_SHORTAGE: 'Material Shortage & BOM Explosion Report',
            EXECUTIVE_SUMMARY: 'Executive Manufacturing Operations Summary',
        };
        const dateStr = new Date().toISOString().slice(0, 10);
        const report = await this.reportRepo.save(this.reportRepo.create({
            tenantId: actor.tenantId,
            reportType,
            title: `${titleMap[reportType]} — ${dateStr}`,
            generatedBy: actor.name,
            status: 'QUEUED',
            isDemo: false,
        }));
        await this.auditService.log({
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            userRole: actor.role,
            action: 'GENERATE_REPORT',
            resource: 'AiReport',
            resourceId: report.id,
            metadata: { reportType },
        });
        if (this.reportQueue) {
            const job = await this.reportQueue.add('generate-report', {
                reportId: report.id,
                tenantId: actor.tenantId,
                reportType,
            });
            report.jobId = String(job.id);
            await this.reportRepo.save(report);
        }
        else {
            const localJobId = `local-job-${Date.now()}`;
            report.jobId = localJobId;
            await this.reportRepo.save(report);
            setImmediate(() => {
                this.processReportJob(report.id, actor.tenantId, reportType).catch((err) => this.logger.error(`Local report job failed: ${err?.message}`));
            });
        }
        return report;
    }
    async processReportJob(reportId, tenantId, reportType) {
        const report = await this.reportRepo.findOne({ where: { id: reportId, tenantId } });
        if (!report)
            return;
        report.status = 'PROCESSING';
        await this.reportRepo.save(report);
        try {
            const snapshot = await this.compileErpSnapshot(tenantId, reportType);
            const { summary, structured, engineMode } = await this.geminiService.generateStructuredReportJson(tenantId, reportType, snapshot);
            report.summary = summary;
            report.contentJson = structured;
            report.engineMode = engineMode;
            report.status = 'COMPLETED';
            await this.reportRepo.save(report);
        }
        catch (err) {
            report.status = 'FAILED';
            report.summary = err?.message || 'Report generation failed';
            await this.reportRepo.save(report);
        }
    }
    async compileErpSnapshot(tenantId, reportType) {
        const generatedAt = new Date().toISOString();
        switch (reportType) {
            case 'DAILY_PRODUCTION': {
                const intel = await this.productionService.getProductionIntelligence(tenantId);
                return {
                    generatedAt,
                    dataType: 'ACTUAL',
                    todaySummary: intel.todaySummary,
                    linePerformance: intel.linePerformance,
                    dailyTrend: intel.dailyTrend,
                };
            }
            case 'INVENTORY_STATUS': {
                const [materials, slowMoving] = await Promise.all([
                    this.inventoryService.getMaterials(tenantId),
                    this.inventoryService.getSlowMovingInventory(tenantId),
                ]);
                const totalValuationUsd = Math.round(materials.reduce((s, m) => s + m.stockValueUsd, 0) * 100) / 100;
                return {
                    generatedAt,
                    dataType: 'ACTUAL',
                    totalSkus: materials.length,
                    totalValuationUsd,
                    slowMovingCount: slowMoving.count,
                    slowMovingTiedCapitalUsd: slowMoving.totalTiedCapitalUsd,
                    materials: materials.map((m) => ({
                        sku: m.sku,
                        name: m.name,
                        category: m.category,
                        availableStock: m.availableStock,
                        unit: m.unit,
                        stockHealth: m.stockHealth,
                        stockValueUsd: m.stockValueUsd,
                    })),
                };
            }
            case 'PRODUCTION_EFFICIENCY': {
                const [intel, bottlenecks] = await Promise.all([
                    this.productionService.getProductionIntelligence(tenantId),
                    this.intelligenceService.getBottlenecks(tenantId),
                ]);
                return {
                    generatedAt,
                    dataType: 'ACTUAL',
                    todaySummary: intel.todaySummary,
                    totals: intel.totals,
                    bottleneckCount: bottlenecks.bottleneckCount,
                    linePerformance: bottlenecks.allLines,
                };
            }
            case 'PENDING_ORDERS': {
                const [orders, predictions] = await Promise.all([
                    this.productionService.getOrders(tenantId, { status: 'PENDING' }),
                    this.intelligenceService.getPredictiveInsights(tenantId),
                ]);
                return {
                    generatedAt,
                    dataType: 'ACTUAL_AND_PREDICTION',
                    pendingCount: orders.length,
                    orders: orders.map((o) => ({
                        orderNumber: o.orderNumber,
                        buyer: o.buyer,
                        styleCode: o.styleCode,
                        plannedQty: o.plannedQty,
                        completedQty: o.completedQty,
                        remainingQty: o.remainingQty,
                        dueDate: o.dueDate,
                        status: o.status,
                    })),
                    atRiskPredictions: predictions.atRiskOrders,
                };
            }
            case 'MATERIAL_SHORTAGE': {
                const shortages = await this.inventoryService.getShortageAnalysis(tenantId);
                return {
                    generatedAt,
                    dataType: 'ACTUAL',
                    ...shortages,
                };
            }
            case 'EXECUTIVE_SUMMARY':
            default: {
                const [dash, shortages, bottlenecks, predictions] = await Promise.all([
                    this.intelligenceService.getDashboardSummary(tenantId),
                    this.inventoryService.getShortageAnalysis(tenantId),
                    this.intelligenceService.getBottlenecks(tenantId),
                    this.intelligenceService.getPredictiveInsights(tenantId),
                ]);
                return {
                    generatedAt,
                    dataType: 'ACTUAL_AND_PREDICTION',
                    kpis: dash.kpis,
                    todayProduction: dash.todayProduction,
                    criticalBottlenecks: bottlenecks.criticalBays,
                    materialShortageCount: shortages.shortageCount,
                    estimatedReplenishmentUsd: shortages.totalEstimatedReplenishmentUsd,
                    predictedAtRiskOrders: predictions.atRiskOrders,
                };
            }
        }
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = ReportsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.AiReport)),
    __param(6, (0, common_1.Optional)()),
    __param(6, (0, bullmq_1.InjectQueue)(exports.REPORT_QUEUE_NAME)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        production_service_1.ProductionService,
        inventory_service_1.InventoryService,
        intelligence_service_1.IntelligenceService,
        gemini_service_1.GeminiService,
        audit_service_1.AuditService,
        bullmq_2.Queue])
], ReportsService);
//# sourceMappingURL=reports.service.js.map