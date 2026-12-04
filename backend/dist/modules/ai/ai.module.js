"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiModule = void 0;
const common_1 = require("@nestjs/common");
const ai_tools_service_1 = require("./ai-tools.service");
const gemini_service_1 = require("./gemini.service");
const ai_controller_1 = require("./ai.controller");
const production_module_1 = require("../production/production.module");
const inventory_module_1 = require("../inventory/inventory.module");
const intelligence_module_1 = require("../intelligence/intelligence.module");
let AiModule = class AiModule {
};
exports.AiModule = AiModule;
exports.AiModule = AiModule = __decorate([
    (0, common_1.Module)({
        imports: [production_module_1.ProductionModule, inventory_module_1.InventoryModule, intelligence_module_1.IntelligenceModule],
        controllers: [ai_controller_1.AiController],
        providers: [ai_tools_service_1.AiToolsService, gemini_service_1.GeminiService],
        exports: [gemini_service_1.GeminiService, ai_tools_service_1.AiToolsService],
    })
], AiModule);
//# sourceMappingURL=ai.module.js.map