"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ReportsModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsModule = void 0;
const common_1 = require("@nestjs/common");
const bullmq_1 = require("@nestjs/bullmq");
const reports_service_1 = require("./reports.service");
const reports_controller_1 = require("./reports.controller");
const reports_processor_1 = require("./reports.processor");
const production_module_1 = require("../production/production.module");
const inventory_module_1 = require("../inventory/inventory.module");
const intelligence_module_1 = require("../intelligence/intelligence.module");
const ai_module_1 = require("../ai/ai.module");
let ReportsModule = ReportsModule_1 = class ReportsModule {
    static register() {
        const redisEnabled = process.env.REDIS_ENABLED === 'true';
        const imports = [
            production_module_1.ProductionModule,
            inventory_module_1.InventoryModule,
            intelligence_module_1.IntelligenceModule,
            ai_module_1.AiModule,
        ];
        const providers = [reports_service_1.ReportsService];
        if (redisEnabled) {
            imports.push(bullmq_1.BullModule.registerQueue({
                name: reports_service_1.REPORT_QUEUE_NAME,
            }));
            providers.push(reports_processor_1.ReportsProcessor);
        }
        return {
            module: ReportsModule_1,
            imports,
            controllers: [reports_controller_1.ReportsController],
            providers,
            exports: [reports_service_1.ReportsService],
        };
    }
};
exports.ReportsModule = ReportsModule;
exports.ReportsModule = ReportsModule = ReportsModule_1 = __decorate([
    (0, common_1.Module)({})
], ReportsModule);
//# sourceMappingURL=reports.module.js.map