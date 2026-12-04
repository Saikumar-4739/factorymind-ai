import { IntelligenceService } from './intelligence.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
declare class UpdateAlertDto {
    status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
}
declare class DecideApprovalDto {
    decision: 'APPROVED' | 'REJECTED';
    reviewNote?: string;
}
export declare class IntelligenceController {
    private readonly intelligenceService;
    constructor(intelligenceService: IntelligenceService);
    getDashboard(user: AuthUser): Promise<{
        isDemoData: boolean;
        tenantName: string;
        kpis: {
            totalOrders: number;
            inProgressOrders: number;
            completedOrders: number;
            delayedOrders: number;
            inventoryAvailabilityPct: number;
            materialShortageAlerts: number;
            overallEfficiencyPct: number;
            openAlertsCount: number;
            pendingApprovalsCount: number;
        };
        todayProduction: {
            date: string;
            plannedOutput: number;
            actualOutput: number;
            attainmentPct: number;
            actualEfficiencyPct: number;
            targetEfficiencyPct: number;
            downtimeMinutes: number;
            defectCount: number;
        };
        dailyTrend: {
            date: string;
            plannedOutput: number;
            actualOutput: number;
            attainmentPct: number;
            actualEfficiencyPct: number;
            targetEfficiencyPct: number;
            downtimeMinutes: number;
            defectCount: number;
        }[];
        linePerformance: {
            totalPlanned: number;
            totalActual: number;
            totalDowntime: number;
            activeOrders: number;
            variancePct: number;
            id: string;
            tenantId: string;
            code: string;
            name: string;
            department: "CUTTING" | "SEWING" | "WASHING" | "FINISHING" | "PACKING";
            dailyCapacityUnits: number;
            operatorCount: number;
            targetEfficiencyPct: number;
            currentEfficiencyPct: number;
            supervisorName: string;
            status: "ACTIVE" | "MAINTENANCE" | "BOTTLENECK";
            isDemo: boolean;
            createdAt: Date;
            updatedAt: Date;
        }[];
        orderStatusBreakdown: {
            status: string;
            count: number;
        }[];
        aiInsights: {
            id: string;
            type: string;
            severity: string;
            title: string;
            detail: string;
            actionLabel: string;
            targetModule: string;
        }[];
        recentAlerts: import("../../database/entities").Alert[];
        pendingApprovals: import("../../database/entities").ApprovalAction[];
    }>;
    getBottlenecks(user: AuthUser): Promise<{
        bottleneckCount: number;
        criticalBays: {
            lineId: string;
            lineCode: string;
            lineName: string;
            department: "CUTTING" | "SEWING" | "WASHING" | "FINISHING" | "PACKING";
            supervisorName: string;
            targetEfficiencyPct: number;
            currentEfficiencyPct: number;
            efficiencyGap: number;
            avgDowntimeMin: number;
            avgDefectsPerShift: number;
            remainingWip: number;
            wipDaysBacklog: number;
            primaryStation: string;
            bottleneckScore: number;
            severity: "CRITICAL" | "MODERATE" | "NORMAL";
            recommendation: string;
            activeOrderNumbers: string[];
        }[];
        allLines: {
            lineId: string;
            lineCode: string;
            lineName: string;
            department: "CUTTING" | "SEWING" | "WASHING" | "FINISHING" | "PACKING";
            supervisorName: string;
            targetEfficiencyPct: number;
            currentEfficiencyPct: number;
            efficiencyGap: number;
            avgDowntimeMin: number;
            avgDefectsPerShift: number;
            remainingWip: number;
            wipDaysBacklog: number;
            primaryStation: string;
            bottleneckScore: number;
            severity: "CRITICAL" | "MODERATE" | "NORMAL";
            recommendation: string;
            activeOrderNumbers: string[];
        }[];
    }>;
    getPredictions(user: AuthUser): Promise<{
        disclaimer: string;
        atRiskOrders: {
            dataType: "PREDICTION";
            orderId: string;
            orderNumber: string;
            buyer: string;
            styleCode: string;
            styleName: string;
            dueDate: string;
            daysUntilDue: number;
            remainingQty: number;
            avgDailyOutput: number;
            projectedDaysNeeded: number;
            projectedDelayDays: number;
            riskScore: number;
            riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
            missingMaterials: string[];
            reasoning: string;
        }[];
        allOrderPredictions: {
            dataType: "PREDICTION";
            orderId: string;
            orderNumber: string;
            buyer: string;
            styleCode: string;
            styleName: string;
            dueDate: string;
            daysUntilDue: number;
            remainingQty: number;
            avgDailyOutput: number;
            projectedDaysNeeded: number;
            projectedDelayDays: number;
            riskScore: number;
            riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
            missingMaterials: string[];
            reasoning: string;
        }[];
        stockoutPredictions: {
            dataType: "PREDICTION";
            sku: string;
            name: string;
            availableStock: number;
            unit: string;
            dailyBurnRate: number;
            estimatedDaysUntilStockout: number;
            leadTimeDays: number;
            stockoutBeforeReplenishment: boolean;
        }[];
    }>;
    getAlerts(user: AuthUser, status?: string): Promise<import("../../database/entities").Alert[]>;
    updateAlert(user: AuthUser, id: string, dto: UpdateAlertDto): Promise<import("../../database/entities").Alert>;
    getApprovals(user: AuthUser): Promise<import("../../database/entities").ApprovalAction[]>;
    decideApproval(user: AuthUser, id: string, dto: DecideApprovalDto): Promise<import("../../database/entities").ApprovalAction>;
}
export {};
