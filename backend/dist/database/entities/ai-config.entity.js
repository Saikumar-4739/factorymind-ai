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
exports.AiConfig = void 0;
const typeorm_1 = require("typeorm");
let AiConfig = class AiConfig {
    id;
    tenantId;
    geminiModel;
    temperature;
    maxTokens;
    geminiApiKeyEncrypted;
    voiceEnabled;
    requireHumanApprovalForActions;
    autoInsightIntervalMinutes;
    customSystemInstructions;
    demoModeEnabled;
    createdAt;
    updatedAt;
};
exports.AiConfig = AiConfig;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], AiConfig.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], AiConfig.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, default: 'gemini-2.5-flash' }),
    __metadata("design:type", String)
], AiConfig.prototype, "geminiModel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 0.2 }),
    __metadata("design:type", Number)
], AiConfig.prototype, "temperature", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 2048 }),
    __metadata("design:type", Number)
], AiConfig.prototype, "maxTokens", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], AiConfig.prototype, "geminiApiKeyEncrypted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], AiConfig.prototype, "voiceEnabled", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], AiConfig.prototype, "requireHumanApprovalForActions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 15 }),
    __metadata("design:type", Number)
], AiConfig.prototype, "autoInsightIntervalMinutes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], AiConfig.prototype, "customSystemInstructions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], AiConfig.prototype, "demoModeEnabled", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], AiConfig.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], AiConfig.prototype, "updatedAt", void 0);
exports.AiConfig = AiConfig = __decorate([
    (0, typeorm_1.Entity)('ai_configs'),
    (0, typeorm_1.Index)(['tenantId'], { unique: true })
], AiConfig);
//# sourceMappingURL=ai-config.entity.js.map