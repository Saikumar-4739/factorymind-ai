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
exports.ProductionLine = void 0;
const typeorm_1 = require("typeorm");
let ProductionLine = class ProductionLine {
    id;
    tenantId;
    code;
    name;
    department;
    dailyCapacityUnits;
    operatorCount;
    targetEfficiencyPct;
    currentEfficiencyPct;
    supervisorName;
    status;
    isDemo;
    createdAt;
    updatedAt;
};
exports.ProductionLine = ProductionLine;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ProductionLine.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], ProductionLine.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40 }),
    __metadata("design:type", String)
], ProductionLine.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], ProductionLine.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64 }),
    __metadata("design:type", String)
], ProductionLine.prototype, "department", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 500 }),
    __metadata("design:type", Number)
], ProductionLine.prototype, "dailyCapacityUnits", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 32 }),
    __metadata("design:type", Number)
], ProductionLine.prototype, "operatorCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 85 }),
    __metadata("design:type", Number)
], ProductionLine.prototype, "targetEfficiencyPct", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 80 }),
    __metadata("design:type", Number)
], ProductionLine.prototype, "currentEfficiencyPct", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], ProductionLine.prototype, "supervisorName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, default: 'ACTIVE' }),
    __metadata("design:type", String)
], ProductionLine.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], ProductionLine.prototype, "isDemo", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], ProductionLine.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], ProductionLine.prototype, "updatedAt", void 0);
exports.ProductionLine = ProductionLine = __decorate([
    (0, typeorm_1.Entity)('production_lines'),
    (0, typeorm_1.Index)(['tenantId', 'code'], { unique: true })
], ProductionLine);
//# sourceMappingURL=production-line.entity.js.map