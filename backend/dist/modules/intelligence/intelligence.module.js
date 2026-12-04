"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntelligenceModule = void 0;
const common_1 = require("@nestjs/common");
const intelligence_service_1 = require("./intelligence.service");
const intelligence_controller_1 = require("./intelligence.controller");
const production_module_1 = require("../production/production.module");
const inventory_module_1 = require("../inventory/inventory.module");
let IntelligenceModule = class IntelligenceModule {
};
exports.IntelligenceModule = IntelligenceModule;
exports.IntelligenceModule = IntelligenceModule = __decorate([
    (0, common_1.Module)({
        imports: [production_module_1.ProductionModule, inventory_module_1.InventoryModule],
        controllers: [intelligence_controller_1.IntelligenceController],
        providers: [intelligence_service_1.IntelligenceService],
        exports: [intelligence_service_1.IntelligenceService],
    })
], IntelligenceModule);
//# sourceMappingURL=intelligence.module.js.map