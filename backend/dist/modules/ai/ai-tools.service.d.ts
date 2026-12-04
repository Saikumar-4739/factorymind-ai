import { FunctionDeclaration } from '@google/genai';
import { ProductionService } from '../production/production.service';
import { InventoryService } from '../inventory/inventory.service';
import { IntelligenceService } from '../intelligence/intelligence.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export interface ToolExecutionSource {
    module: string;
    label: string;
    recordCount?: number;
    dataType: 'ACTUAL' | 'PREDICTION';
}
export interface ToolVisualPayload {
    chartType?: 'bar' | 'line';
    chartTitle?: string;
    xKey?: string;
    series?: Array<{
        dataKey: string;
        name: string;
        color: string;
    }>;
    chartData?: Array<Record<string, unknown>>;
    tableTitle?: string;
    tableColumns?: Array<{
        title: string;
        dataIndex: string;
        key: string;
    }>;
    tableData?: Array<Record<string, unknown>>;
    approvalCard?: {
        id: string;
        title: string;
        description: string;
        status: string;
    };
}
export declare class AiToolsService {
    private readonly productionService;
    private readonly inventoryService;
    private readonly intelligenceService;
    private readonly auditService;
    constructor(productionService: ProductionService, inventoryService: InventoryService, intelligenceService: IntelligenceService, auditService: AuditService);
    getToolDeclarations(): FunctionDeclaration[];
    executeTool(actor: AuthUser, name: string, args?: Record<string, unknown>): Promise<{
        result: unknown;
        source: ToolExecutionSource;
        visuals?: Partial<ToolVisualPayload>;
    }>;
}
