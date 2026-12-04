import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ReportsService, REPORT_QUEUE_NAME } from './reports.service';
import { ReportType } from '../../database/entities';

@Processor(REPORT_QUEUE_NAME)
export class ReportsProcessor extends WorkerHost {
  constructor(private readonly reportsService: ReportsService) {
    super();
  }

  async process(
    job: Job<{ reportId: string; tenantId: string; reportType: ReportType }>,
  ): Promise<void> {
    await this.reportsService.processReportJob(
      job.data.reportId,
      job.data.tenantId,
      job.data.reportType,
    );
  }
}
