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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiToolsService = void 0;
const common_1 = require("@nestjs/common");
const genai_1 = require("@google/genai");
const production_service_1 = require("../production/production.service");
const inventory_service_1 = require("../inventory/inventory.service");
const intelligence_service_1 = require("../intelligence/intelligence.service");
const audit_service_1 = require("../audit/audit.service");
let AiToolsService = class AiToolsService {
    productionService;
    inventoryService;
    intelligenceService;
    auditService;
    constructor(productionService, inventoryService, intelligenceService, auditService) {
        this.productionService = productionService;
        this.inventoryService = inventoryService;
        this.intelligenceService = intelligenceService;
        this.auditService = auditService;
    }
    getToolDeclarations() {
        return [
            {
                name: 'get_dashboard_kpis',
                description: "Get today's factory-wide manufacturing KPIs including total orders, in-progress, completed, delayed counts, overall efficiency %, inventory availability %, and today's planned vs actual output.",
                parameters: { type: genai_1.Type.OBJECT, properties: {} },
            },
            {
                name: 'get_production_orders',
                description: 'Retrieve production orders filtered by status (ALL, PENDING, DELAYED, COMPLETED, SEWING, CUTTING, FINISHING, ON_HOLD), lineCode (e.g. LINE-B), or search term (order number, buyer, style).',
                parameters: {
                    type: genai_1.Type.OBJECT,
                    properties: {
                        status: { type: genai_1.Type.STRING, description: 'Order status filter' },
                        lineCode: { type: genai_1.Type.STRING, description: 'Production line code' },
                        search: { type: genai_1.Type.STRING, description: 'Search buyer, order number, or style' },
                    },
                },
            },
            {
                name: 'get_production_efficiency',
                description: 'Get 7-day planned vs actual production output, shift efficiency trends, defect rates, and line-by-line efficiency variance.',
                parameters: { type: genai_1.Type.OBJECT, properties: {} },
            },
            {
                name: 'get_bottlenecks',
                description: 'Analyze manufacturing bays and sewing lines for bottlenecks, machine downtime, WIP backlogs, efficiency gaps, and corrective recommendations.',
                parameters: { type: genai_1.Type.OBJECT, properties: {} },
            },
            {
                name: 'get_inventory_status',
                description: 'Get real-time raw material stock levels, available vs reserved stock, stock health, and slow-moving excess inventory.',
                parameters: {
                    type: genai_1.Type.OBJECT,
                    properties: {
                        category: { type: genai_1.Type.STRING, description: 'Material category or ALL' },
                        onlySlowMoving: { type: genai_1.Type.BOOLEAN, description: 'If true, return slow-moving excess stock' },
                    },
                },
            },
            {
                name: 'get_material_shortages',
                description: 'Perform BOM explosion against all pending production orders to compute exact raw material requirements, net shortages, affected POs, and recommended replenishment quantities.',
                parameters: { type: genai_1.Type.OBJECT, properties: {} },
            },
            {
                name: 'get_delivery_risk_predictions',
                description: 'Retrieve predictive delivery risk analysis (PREDICTION) for open production orders and forecasted stockout horizons for raw materials.',
                parameters: { type: genai_1.Type.OBJECT, properties: {} },
            },
            {
                name: 'get_alerts',
                description: 'Retrieve active factory alerts and operational warnings.',
                parameters: {
                    type: genai_1.Type.OBJECT,
                    properties: {
                        status: { type: genai_1.Type.STRING, description: 'OPEN, ACKNOWLEDGED, RESOLVED, or ALL' },
                    },
                },
            },
            {
                name: 'create_replenishment_request',
                description: 'Create a human-approval request for material replenishment or urgent operational action. Sensitive actions always require human approval before execution.',
                parameters: {
                    type: genai_1.Type.OBJECT,
                    properties: {
                        sku: { type: genai_1.Type.STRING, description: 'Raw material SKU e.g. ZIP-YKK-5IN' },
                        quantity: { type: genai_1.Type.NUMBER, description: 'Recommended order quantity' },
                        reasoning: { type: genai_1.Type.STRING, description: 'Clear data-backed justification' },
                    },
                    required: ['sku', 'quantity', 'reasoning'],
                },
            },
        ];
    }
    async executeTool(actor, name, args = {}) {
        const tenantId = actor.tenantId;
        await this.auditService.log({
            tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            userRole: actor.role,
            action: `AI_TOOL_${name.toUpperCase()}`,
            resource: 'AiTool',
            metadata: args,
        });
        switch (name) {
            case 'get_dashboard_kpis': {
                const dash = await this.intelligenceService.getDashboardSummary(tenantId);
                return {
                    result: {
                        isDemoData: dash.isDemoData,
                        kpis: dash.kpis,
                        todayProduction: dash.todayProduction,
                        linePerformance: dash.linePerformance.map((l) => ({
                            code: l.code,
                            name: l.name,
                            currentEfficiencyPct: l.currentEfficiencyPct,
                            targetEfficiencyPct: l.targetEfficiencyPct,
                            status: l.status,
                        })),
                    },
                    source: {
                        module: 'Dashboard & ERP Summary',
                        label: 'Live KPIs & Today Production Logs',
                        recordCount: dash.kpis.totalOrders,
                        dataType: 'ACTUAL',
                    },
                    visuals: {
                        chartType: 'bar',
                        chartTitle: '7-Day Planned vs Actual Production Output',
                        xKey: 'date',
                        series: [
                            { dataKey: 'plannedOutput', name: 'Planned', color: '#94a3b8' },
                            { dataKey: 'actualOutput', name: 'Actual', color: '#16a34a' },
                        ],
                        chartData: dash.dailyTrend,
                    },
                };
            }
            case 'get_production_orders': {
                const orders = await this.productionService.getOrders(tenantId, {
                    status: typeof args.status === 'string' ? args.status : undefined,
                    lineCode: typeof args.lineCode === 'string' ? args.lineCode : undefined,
                    search: typeof args.search === 'string' ? args.search : undefined,
                });
                return {
                    result: orders.map((o) => ({
                        orderNumber: o.orderNumber,
                        buyer: o.buyer,
                        styleCode: o.styleCode,
                        styleName: o.styleName,
                        lineCode: o.lineCode,
                        plannedQty: o.plannedQty,
                        completedQty: o.completedQty,
                        remainingQty: o.remainingQty,
                        completionPct: o.completionPct,
                        dueDate: o.dueDate,
                        status: o.status,
                        priority: o.priority,
                        efficiencyPct: o.efficiencyPct,
                        delayReason: o.delayReason,
                    })),
                    source: {
                        module: 'Production Orders',
                        label: `Orders (${args.status || 'ALL'})`,
                        recordCount: orders.length,
                        dataType: 'ACTUAL',
                    },
                    visuals: {
                        tableTitle: `Production Orders (${orders.length})`,
                        tableColumns: [
                            { title: 'Order #', dataIndex: 'orderNumber', key: 'orderNumber' },
                            { title: 'Buyer', dataIndex: 'buyer', key: 'buyer' },
                            { title: 'Style', dataIndex: 'styleCode', key: 'styleCode' },
                            { title: 'Line', dataIndex: 'lineCode', key: 'lineCode' },
                            { title: 'Progress', dataIndex: 'progressLabel', key: 'progressLabel' },
                            { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
                            { title: 'Status', dataIndex: 'status', key: 'status' },
                        ],
                        tableData: orders.slice(0, 10).map((o) => ({
                            key: o.id,
                            orderNumber: o.orderNumber,
                            buyer: o.buyer,
                            styleCode: o.styleCode,
                            lineCode: o.lineCode,
                            progressLabel: `${o.completedQty}/${o.plannedQty} (${o.completionPct}%)`,
                            dueDate: o.dueDate,
                            status: o.status,
                        })),
                    },
                };
            }
            case 'get_production_efficiency': {
                const intel = await this.productionService.getProductionIntelligence(tenantId);
                return {
                    result: {
                        todaySummary: intel.todaySummary,
                        dailyTrend: intel.dailyTrend,
                        linePerformance: intel.linePerformance.map((l) => ({
                            code: l.code,
                            name: l.name,
                            currentEfficiencyPct: l.currentEfficiencyPct,
                            targetEfficiencyPct: l.targetEfficiencyPct,
                            variancePct: l.variancePct,
                            totalDowntime: l.totalDowntime,
                            status: l.status,
                        })),
                        totals: intel.totals,
                    },
                    source: {
                        module: 'Production Intelligence',
                        label: '7-Day Shift Logs & Line Efficiency',
                        recordCount: intel.dailyTrend.length,
                        dataType: 'ACTUAL',
                    },
                    visuals: {
                        chartType: 'line',
                        chartTitle: 'Production Efficiency Trend (%) — Actual vs Target',
                        xKey: 'date',
                        series: [
                            { dataKey: 'targetEfficiencyPct', name: 'Target %', color: '#94a3b8' },
                            { dataKey: 'actualEfficiencyPct', name: 'Actual %', color: '#16a34a' },
                        ],
                        chartData: intel.dailyTrend,
                    },
                };
            }
            case 'get_bottlenecks': {
                const bn = await this.intelligenceService.getBottlenecks(tenantId);
                return {
                    result: bn,
                    source: {
                        module: 'Bottleneck Detection',
                        label: 'Line WIP, Downtime & SMV Variance',
                        recordCount: bn.allLines.length,
                        dataType: 'ACTUAL',
                    },
                    visuals: {
                        chartType: 'bar',
                        chartTitle: 'Line Bottleneck Severity Score (0-100)',
                        xKey: 'lineCode',
                        series: [{ dataKey: 'bottleneckScore', name: 'Bottleneck Score', color: '#ef4444' }],
                        chartData: bn.allLines,
                    },
                };
            }
            case 'get_inventory_status': {
                if (args.onlySlowMoving) {
                    const slow = await this.inventoryService.getSlowMovingInventory(tenantId);
                    return {
                        result: slow,
                        source: {
                            module: 'Inventory Intelligence',
                            label: 'Slow-Moving & Excess Stock Analysis',
                            recordCount: slow.count,
                            dataType: 'ACTUAL',
                        },
                    };
                }
                const mats = await this.inventoryService.getMaterials(tenantId, {
                    category: typeof args.category === 'string' ? args.category : undefined,
                });
                return {
                    result: mats.map((m) => ({
                        sku: m.sku,
                        name: m.name,
                        category: m.category,
                        unit: m.unit,
                        currentStock: m.currentStock,
                        reservedStock: m.reservedStock,
                        availableStock: m.availableStock,
                        reorderLevel: m.reorderLevel,
                        stockHealth: m.stockHealth,
                        daysOfCover: m.daysOfCover,
                        supplierName: m.supplierName,
                    })),
                    source: {
                        module: 'Inventory Intelligence',
                        label: 'Real-Time Raw Material Balances',
                        recordCount: mats.length,
                        dataType: 'ACTUAL',
                    },
                };
            }
            case 'get_material_shortages': {
                const shortages = await this.inventoryService.getShortageAnalysis(tenantId);
                return {
                    result: shortages,
                    source: {
                        module: 'Material Shortage Analysis',
                        label: `BOM Explosion (${shortages.pendingOrdersCount} Pending Orders)`,
                        recordCount: shortages.shortageCount,
                        dataType: 'ACTUAL',
                    },
                    visuals: {
                        tableTitle: 'Raw Material Shortages & BOM Requirements',
                        tableColumns: [
                            { title: 'SKU', dataIndex: 'sku', key: 'sku' },
                            { title: 'Material', dataIndex: 'name', key: 'name' },
                            { title: 'Available', dataIndex: 'availableLabel', key: 'availableLabel' },
                            { title: 'BOM Needed', dataIndex: 'neededLabel', key: 'neededLabel' },
                            { title: 'Net Deficit', dataIndex: 'deficitLabel', key: 'deficitLabel' },
                            { title: 'Severity', dataIndex: 'severity', key: 'severity' },
                        ],
                        tableData: shortages.shortages.slice(0, 8).map((s) => ({
                            key: s.materialId,
                            sku: s.sku,
                            name: s.name,
                            availableLabel: `${s.availableStock} ${s.unit}`,
                            neededLabel: `${s.grossRequiredForPendingOrders} ${s.unit}`,
                            deficitLabel: `${s.netShortage} ${s.unit}`,
                            severity: s.severity,
                        })),
                    },
                };
            }
            case 'get_delivery_risk_predictions': {
                const pred = await this.intelligenceService.getPredictiveInsights(tenantId);
                return {
                    result: pred,
                    source: {
                        module: 'Predictive Insights',
                        label: 'Delivery Risk & Stockout Forecast',
                        recordCount: pred.atRiskOrders.length,
                        dataType: 'PREDICTION',
                    },
                    visuals: {
                        tableTitle: 'Predicted Delivery Risks (Forecast)',
                        tableColumns: [
                            { title: 'Order #', dataIndex: 'orderNumber', key: 'orderNumber' },
                            { title: 'Buyer', dataIndex: 'buyer', key: 'buyer' },
                            { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
                            { title: 'Proj. Delay', dataIndex: 'delayLabel', key: 'delayLabel' },
                            { title: 'Risk Score', dataIndex: 'riskScoreLabel', key: 'riskScoreLabel' },
                        ],
                        tableData: pred.allOrderPredictions.slice(0, 8).map((p) => ({
                            key: p.orderId,
                            orderNumber: p.orderNumber,
                            buyer: p.buyer,
                            dueDate: p.dueDate,
                            delayLabel: p.projectedDelayDays > 0 ? `+${p.projectedDelayDays} days` : 'On Track',
                            riskScoreLabel: `${p.riskScore}/100 (${p.riskLevel})`,
                        })),
                    },
                };
            }
            case 'get_alerts': {
                const alerts = await this.intelligenceService.getAlerts(tenantId, typeof args.status === 'string' ? args.status : 'OPEN');
                return {
                    result: alerts,
                    source: {
                        module: 'Alerts & Notifications',
                        label: 'Operational Alerts',
                        recordCount: alerts.length,
                        dataType: 'ACTUAL',
                    },
                };
            }
            case 'create_replenishment_request': {
                const sku = String(args.sku || 'UNKNOWN');
                const quantity = Number(args.quantity || 0);
                const reasoning = String(args.reasoning || 'AI-recommended material replenishment.');
                const mats = await this.inventoryService.getMaterials(tenantId);
                const mat = mats.find((m) => m.sku.toLowerCase() === sku.toLowerCase());
                const estCost = mat ? Math.round(quantity * mat.unitCost * 100) / 100 : 0;
                const approval = await this.intelligenceService.createApprovalRequest({
                    tenantId,
                    actionType: 'MATERIAL_REPLENISHMENT',
                    title: `Approve PO: ${quantity} ${mat?.unit || 'units'} of ${sku}`,
                    description: `AI Assistant prepared replenishment request for ${mat?.name || sku} (Est. $${estCost.toLocaleString()}) from ${mat?.supplierName || 'Approved Supplier'}.`,
                    reasoning,
                    payload: {
                        sku: mat?.sku || sku,
                        quantity,
                        estimatedCostUsd: estCost,
                        supplier: mat?.supplierName || 'Approved Supplier',
                    },
                    requestedBy: `${actor.name} via FactoryMind AI`,
                    aiGenerated: true,
                });
                return {
                    result: {
                        status: 'PENDING_HUMAN_APPROVAL',
                        approvalId: approval.id,
                        message: 'Replenishment request queued for human approval. Inventory will not be modified until approved by an authorized manager.',
                    },
                    source: {
                        module: 'Human Approval Queue',
                        label: 'Created Pending Approval Action',
                        recordCount: 1,
                        dataType: 'ACTUAL',
                    },
                    visuals: {
                        approvalCard: {
                            id: approval.id,
                            title: approval.title,
                            description: approval.description,
                            status: approval.status,
                        },
                    },
                };
            }
            default:
                return {
                    result: { error: `Unknown tool ${name}` },
                    source: { module: 'System', label: name, dataType: 'ACTUAL' },
                };
        }
    }
};
exports.AiToolsService = AiToolsService;
exports.AiToolsService = AiToolsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [production_service_1.ProductionService,
        inventory_service_1.InventoryService,
        intelligence_service_1.IntelligenceService,
        audit_service_1.AuditService])
], AiToolsService);
//# sourceMappingURL=ai-tools.service.js.map