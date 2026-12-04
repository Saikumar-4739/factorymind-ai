import { WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ReportsService } from './reports.service';
import { ReportType } from '../../database/entities';
export declare class ReportsProcessor extends WorkerHost {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    process(job: Job<{
        reportId: string;
        tenantId: string;
        reportType: ReportType;
    }>): Promise<void>;
}
