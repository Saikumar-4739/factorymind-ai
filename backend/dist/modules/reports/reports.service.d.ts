import { Repository } from 'typeorm';
import { Queue } from 'bullmq';
import { AiReport, ReportType } from '../../database/entities';
import { ProductionService } from '../production/production.service';
import { InventoryService } from '../inventory/inventory.service';
import { IntelligenceService } from '../intelligence/intelligence.service';
import { GeminiService } from '../ai/gemini.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare const REPORT_QUEUE_NAME = "factorymind-reports";
export declare class ReportsService {
    private readonly reportRepo;
    private readonly productionService;
    private readonly inventoryService;
    private readonly intelligenceService;
    private readonly geminiService;
    private readonly auditService;
    private readonly reportQueue?;
    private readonly logger;
    constructor(reportRepo: Repository<AiReport>, productionService: ProductionService, inventoryService: InventoryService, intelligenceService: IntelligenceService, geminiService: GeminiService, auditService: AuditService, reportQueue?: Queue | undefined);
    listReports(tenantId: string): Promise<AiReport[]>;
    getReport(tenantId: string, id: string): Promise<AiReport>;
    requestReport(actor: AuthUser, reportType: ReportType): Promise<AiReport>;
    processReportJob(reportId: string, tenantId: string, reportType: ReportType): Promise<void>;
    private compileErpSnapshot;
}
