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
exports.ReportsProcessor = void 0;
const bullmq_1 = require("@nestjs/bullmq");
const reports_service_1 = require("./reports.service");
let ReportsProcessor = class ReportsProcessor extends bullmq_1.WorkerHost {
    reportsService;
    constructor(reportsService) {
        super();
        this.reportsService = reportsService;
    }
    async process(job) {
        await this.reportsService.processReportJob(job.data.reportId, job.data.tenantId, job.data.reportType);
    }
};
exports.ReportsProcessor = ReportsProcessor;
exports.ReportsProcessor = ReportsProcessor = __decorate([
    (0, bullmq_1.Processor)(reports_service_1.REPORT_QUEUE_NAME),
    __metadata("design:paramtypes", [reports_service_1.ReportsService])
], ReportsProcessor);
//# sourceMappingURL=reports.processor.js.map