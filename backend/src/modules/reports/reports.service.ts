import { Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { AiReport, ReportType } from '../../database/entities';
import { ProductionService } from '../production/production.service';
import { InventoryService } from '../inventory/inventory.service';
import { IntelligenceService } from '../intelligence/intelligence.service';
import { GeminiService } from '../ai/gemini.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';

export const REPORT_QUEUE_NAME = 'factorymind-reports';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectRepository(AiReport) private readonly reportRepo: Repository<AiReport>,
    private readonly productionService: ProductionService,
    private readonly inventoryService: InventoryService,
    private readonly intelligenceService: IntelligenceService,
    private readonly geminiService: GeminiService,
    private readonly auditService: AuditService,
    @Optional() @InjectQueue(REPORT_QUEUE_NAME) private readonly reportQueue?: Queue,
  ) {}

  async listReports(tenantId: string) {
    return this.reportRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  async getReport(tenantId: string, id: string) {
    const r = await this.reportRepo.findOne({ where: { id, tenantId } });
    if (!r) throw new NotFoundException('Report not found');
    return r;
  }

  async requestReport(actor: AuthUser, reportType: ReportType) {
    const titleMap: Record<ReportType, string> = {
      DAILY_PRODUCTION: 'Daily Production Summary Report',
      INVENTORY_STATUS: 'Inventory Status & Valuation Report',
      PRODUCTION_EFFICIENCY: 'Production Efficiency & Line OEE Report',
      PENDING_ORDERS: 'Pending & At-Risk Orders Report',
      MATERIAL_SHORTAGE: 'Material Shortage & BOM Explosion Report',
      EXECUTIVE_SUMMARY: 'Executive Manufacturing Operations Summary',
    };

    const dateStr = new Date().toISOString().slice(0, 10);
    const report = await this.reportRepo.save(
      this.reportRepo.create({
        tenantId: actor.tenantId,
        reportType,
        title: `${titleMap[reportType]} — ${dateStr}`,
        generatedBy: actor.name,
        status: 'QUEUED',
        isDemo: false,
      }),
    );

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
    } else {
      // In-process async background execution when Redis is disabled
      const localJobId = `local-job-${Date.now()}`;
      report.jobId = localJobId;
      await this.reportRepo.save(report);
      setImmediate(() => {
        this.processReportJob(report.id, actor.tenantId, reportType).catch((err) =>
          this.logger.error(`Local report job failed: ${err?.message}`),
        );
      });
    }

    return report;
  }

  async processReportJob(reportId: string, tenantId: string, reportType: ReportType) {
    const report = await this.reportRepo.findOne({ where: { id: reportId, tenantId } });
    if (!report) return;

    report.status = 'PROCESSING';
    await this.reportRepo.save(report);

    try {
      const snapshot = await this.compileErpSnapshot(tenantId, reportType);
      const { summary, structured, engineMode } =
        await this.geminiService.generateStructuredReportJson(
          tenantId,
          reportType,
          snapshot,
        );

      report.summary = summary;
      report.contentJson = structured;
      report.engineMode = engineMode;
      report.status = 'COMPLETED';
      await this.reportRepo.save(report);
    } catch (err: any) {
      report.status = 'FAILED';
      report.summary = err?.message || 'Report generation failed';
      await this.reportRepo.save(report);
    }
  }

  private async compileErpSnapshot(tenantId: string, reportType: ReportType) {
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
        const totalValuationUsd = Math.round(
          materials.reduce((s, m) => s + m.stockValueUsd, 0) * 100,
        ) / 100;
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
}
