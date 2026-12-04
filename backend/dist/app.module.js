"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const throttler_1 = require("@nestjs/throttler");
const bullmq_1 = require("@nestjs/bullmq");
const core_1 = require("@nestjs/core");
const database_module_1 = require("./database/database.module");
const audit_module_1 = require("./modules/audit/audit.module");
const auth_module_1 = require("./modules/auth/auth.module");
const users_module_1 = require("./modules/users/users.module");
const production_module_1 = require("./modules/production/production.module");
const inventory_module_1 = require("./modules/inventory/inventory.module");
const intelligence_module_1 = require("./modules/intelligence/intelligence.module");
const ai_module_1 = require("./modules/ai/ai.module");
const reports_module_1 = require("./modules/reports/reports.module");
const health_controller_1 = require("./health.controller");
const redisImports = process.env.REDIS_ENABLED === 'true'
    ? [
        bullmq_1.BullModule.forRootAsync({
            inject: [config_1.ConfigService],
            useFactory: (config) => ({
                connection: {
                    host: config.get('REDIS_HOST', 'localhost'),
                    port: Number(config.get('REDIS_PORT', '6379')),
                    password: config.get('REDIS_PASSWORD') || undefined,
                },
            }),
        }),
    ]
    : [];
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ['.env', '../.env'],
            }),
            throttler_1.ThrottlerModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => [
                    {
                        ttl: Number(config.get('THROTTLE_TTL_MS', '60000')),
                        limit: Number(config.get('THROTTLE_LIMIT', '180')),
                    },
                ],
            }),
            ...redisImports,
            database_module_1.DatabaseModule,
            audit_module_1.AuditModule,
            auth_module_1.AuthModule,
            users_module_1.UsersModule,
            production_module_1.ProductionModule,
            inventory_module_1.InventoryModule,
            intelligence_module_1.IntelligenceModule,
            ai_module_1.AiModule,
            reports_module_1.ReportsModule.register(),
        ],
        controllers: [health_controller_1.HealthController],
        providers: [
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map