import { ReportsService } from './reports.service';
import { ReportType } from '../../database/entities';
import { AuthUser } from '../../common/decorators/current-user.decorator';
declare class GenerateReportDto {
    reportType: ReportType;
}
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    list(user: AuthUser): Promise<import("../../database/entities").AiReport[]>;
    getOne(user: AuthUser, id: string): Promise<import("../../database/entities").AiReport>;
    generate(user: AuthUser, dto: GenerateReportDto): Promise<import("../../database/entities").AiReport>;
}
export {};
