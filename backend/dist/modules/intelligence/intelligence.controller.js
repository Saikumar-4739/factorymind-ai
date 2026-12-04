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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntelligenceController = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const intelligence_service_1 = require("./intelligence.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const role_enum_1 = require("../../common/enums/role.enum");
class UpdateAlertDto {
    status;
}
__decorate([
    (0, class_validator_1.IsEnum)(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']),
    __metadata("design:type", String)
], UpdateAlertDto.prototype, "status", void 0);
class DecideApprovalDto {
    decision;
    reviewNote;
}
__decorate([
    (0, class_validator_1.IsEnum)(['APPROVED', 'REJECTED']),
    __metadata("design:type", String)
], DecideApprovalDto.prototype, "decision", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], DecideApprovalDto.prototype, "reviewNote", void 0);
let IntelligenceController = class IntelligenceController {
    intelligenceService;
    constructor(intelligenceService) {
        this.intelligenceService = intelligenceService;
    }
    getDashboard(user) {
        return this.intelligenceService.getDashboardSummary(user.tenantId);
    }
    getBottlenecks(user) {
        return this.intelligenceService.getBottlenecks(user.tenantId);
    }
    getPredictions(user) {
        return this.intelligenceService.getPredictiveInsights(user.tenantId);
    }
    getAlerts(user, status) {
        return this.intelligenceService.getAlerts(user.tenantId, status);
    }
    updateAlert(user, id, dto) {
        return this.intelligenceService.updateAlertStatus(user, id, dto.status);
    }
    getApprovals(user) {
        return this.intelligenceService.getApprovals(user.tenantId);
    }
    decideApproval(user, id, dto) {
        return this.intelligenceService.decideApproval(user, id, dto.decision, dto.reviewNote);
    }
};
exports.IntelligenceController = IntelligenceController;
__decorate([
    (0, common_1.Get)('dashboard'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "getDashboard", null);
__decorate([
    (0, common_1.Get)('bottlenecks'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "getBottlenecks", null);
__decorate([
    (0, common_1.Get)('predictions'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "getPredictions", null);
__decorate([
    (0, common_1.Get)('alerts'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "getAlerts", null);
__decorate([
    (0, common_1.Patch)('alerts/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER, role_enum_1.UserRole.INVENTORY_MANAGER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, UpdateAlertDto]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "updateAlert", null);
__decorate([
    (0, common_1.Get)('approvals'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "getApprovals", null);
__decorate([
    (0, common_1.Post)('approvals/:id/decide'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER, role_enum_1.UserRole.INVENTORY_MANAGER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, DecideApprovalDto]),
    __metadata("design:returntype", void 0)
], IntelligenceController.prototype, "decideApproval", null);
exports.IntelligenceController = IntelligenceController = __decorate([
    (0, common_1.Controller)('intelligence'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [intelligence_service_1.IntelligenceService])
], IntelligenceController);
//# sourceMappingURL=intelligence.controller.js.map