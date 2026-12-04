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
exports.ProductionController = void 0;
const common_1 = require("@nestjs/common");
const production_service_1 = require("./production.service");
const production_dto_1 = require("./dto/production.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const role_enum_1 = require("../../common/enums/role.enum");
let ProductionController = class ProductionController {
    productionService;
    constructor(productionService) {
        this.productionService = productionService;
    }
    getLines(user) {
        return this.productionService.getLines(user.tenantId);
    }
    getStyles(user) {
        return this.productionService.getStyles(user.tenantId);
    }
    getIntelligence(user) {
        return this.productionService.getProductionIntelligence(user.tenantId);
    }
    getOrders(user, status, search, lineCode, priority) {
        return this.productionService.getOrders(user.tenantId, {
            status,
            search,
            lineCode,
            priority,
        });
    }
    getOrderDetail(user, id) {
        return this.productionService.getOrderDetail(user.tenantId, id);
    }
    createOrder(user, dto) {
        return this.productionService.createOrder(user, dto);
    }
    updateOrder(user, id, dto) {
        return this.productionService.updateOrder(user, id, dto);
    }
    logDaily(user, dto) {
        return this.productionService.logDailyProduction(user, dto);
    }
};
exports.ProductionController = ProductionController;
__decorate([
    (0, common_1.Get)('lines'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "getLines", null);
__decorate([
    (0, common_1.Get)('styles'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "getStyles", null);
__decorate([
    (0, common_1.Get)('intelligence'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "getIntelligence", null);
__decorate([
    (0, common_1.Get)('orders'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('search')),
    __param(3, (0, common_1.Query)('lineCode')),
    __param(4, (0, common_1.Query)('priority')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "getOrders", null);
__decorate([
    (0, common_1.Get)('orders/:id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "getOrderDetail", null);
__decorate([
    (0, common_1.Post)('orders'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, production_dto_1.CreateOrderDto]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "createOrder", null);
__decorate([
    (0, common_1.Patch)('orders/:id'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER, role_enum_1.UserRole.SUPERVISOR),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, production_dto_1.UpdateOrderDto]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "updateOrder", null);
__decorate([
    (0, common_1.Post)('logs'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER, role_enum_1.UserRole.SUPERVISOR),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, production_dto_1.LogDailyProductionDto]),
    __metadata("design:returntype", void 0)
], ProductionController.prototype, "logDaily", null);
exports.ProductionController = ProductionController = __decorate([
    (0, common_1.Controller)('production'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [production_service_1.ProductionService])
], ProductionController);
//# sourceMappingURL=production.controller.js.map