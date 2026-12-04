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
exports.DailyProductionLog = void 0;
const typeorm_1 = require("typeorm");
let DailyProductionLog = class DailyProductionLog {
    id;
    tenantId;
    orderId;
    lineId;
    logDate;
    shift;
    plannedOutput;
    actualOutput;
    targetEfficiencyPct;
    actualEfficiencyPct;
    manpowerCount;
    workingMinutes;
    downtimeMinutes;
    bottleneckStation;
    defectCount;
    notes;
    isDemo;
    createdAt;
};
exports.DailyProductionLog = DailyProductionLog;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], DailyProductionLog.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], DailyProductionLog.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], DailyProductionLog.prototype, "orderId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], DailyProductionLog.prototype, "lineId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32 }),
    __metadata("design:type", String)
], DailyProductionLog.prototype, "logDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, default: 'SHIFT_A' }),
    __metadata("design:type", String)
], DailyProductionLog.prototype, "shift", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "plannedOutput", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "actualOutput", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 85 }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "targetEfficiencyPct", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 78 }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "actualEfficiencyPct", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 30 }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "manpowerCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 480 }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "workingMinutes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "downtimeMinutes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], DailyProductionLog.prototype, "bottleneckStation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], DailyProductionLog.prototype, "defectCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], DailyProductionLog.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], DailyProductionLog.prototype, "isDemo", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], DailyProductionLog.prototype, "createdAt", void 0);
exports.DailyProductionLog = DailyProductionLog = __decorate([
    (0, typeorm_1.Entity)('daily_production_logs'),
    (0, typeorm_1.Index)(['tenantId', 'logDate'])
], DailyProductionLog);
//# sourceMappingURL=daily-production-log.entity.js.map