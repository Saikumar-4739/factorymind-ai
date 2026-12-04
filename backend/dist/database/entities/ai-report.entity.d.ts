export type ReportType = 'DAILY_PRODUCTION' | 'INVENTORY_STATUS' | 'PRODUCTION_EFFICIENCY' | 'PENDING_ORDERS' | 'MATERIAL_SHORTAGE' | 'EXECUTIVE_SUMMARY';
export declare class AiReport {
    id: string;
    tenantId: string;
    reportType: ReportType;
    title: string;
    summary: string | null;
    contentJson: Record<string, unknown> | null;
    generatedBy: string;
    jobId: string | null;
    status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    engineMode: string | null;
    isDemo: boolean;
    createdAt: Date;
    updatedAt: Date;
}
