"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseModule = exports.ALL_ENTITIES = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const fs = require("fs");
const path = require("path");
const entities_1 = require("./entities");
const seed_service_1 = require("./seed.service");
exports.ALL_ENTITIES = [
    entities_1.Tenant,
    entities_1.User,
    entities_1.AuditLog,
    entities_1.ProductionLine,
    entities_1.GarmentStyle,
    entities_1.RawMaterial,
    entities_1.BomItem,
    entities_1.ProductionOrder,
    entities_1.DailyProductionLog,
    entities_1.MaterialConsumption,
    entities_1.Alert,
    entities_1.ApprovalAction,
    entities_1.ChatSession,
    entities_1.ChatMessage,
    entities_1.AiReport,
    entities_1.AiConfig,
];
let DatabaseModule = class DatabaseModule {
};
exports.DatabaseModule = DatabaseModule;
exports.DatabaseModule = DatabaseModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forRootAsync({
                inject: [config_1.ConfigService],
                useFactory: (config) => {
                    const dbType = config.get('DB_TYPE', 'mysql');
                    if (dbType === 'sqljs') {
                        const sqlitePath = path.resolve(config.get('DB_SQLITE_PATH', './data/factorymind.sqlite'));
                        const dir = path.dirname(sqlitePath);
                        if (!fs.existsSync(dir)) {
                            fs.mkdirSync(dir, { recursive: true });
                        }
                        return {
                            type: 'sqljs',
                            location: sqlitePath,
                            autoSave: true,
                            entities: exports.ALL_ENTITIES,
                            synchronize: true,
                        };
                    }
                    return {
                        type: 'mysql',
                        host: config.get('DB_HOST', 'localhost'),
                        port: Number(config.get('DB_PORT', '3306')),
                        username: config.get('DB_USERNAME', 'factorymind'),
                        password: config.get('DB_PASSWORD', 'factorymind_secret'),
                        database: config.get('DB_NAME', 'factorymind_ai'),
                        entities: exports.ALL_ENTITIES,
                        synchronize: config.get('NODE_ENV') !== 'production',
                        charset: 'utf8mb4',
                    };
                },
            }),
            typeorm_1.TypeOrmModule.forFeature(exports.ALL_ENTITIES),
        ],
        providers: [seed_service_1.SeedService],
        exports: [typeorm_1.TypeOrmModule, seed_service_1.SeedService],
    })
], DatabaseModule);
//# sourceMappingURL=database.module.js.map