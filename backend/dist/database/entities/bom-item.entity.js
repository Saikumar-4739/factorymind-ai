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
exports.BomItem = void 0;
const typeorm_1 = require("typeorm");
let BomItem = class BomItem {
    id;
    tenantId;
    styleId;
    materialId;
    quantityPerUnit;
    wastagePct;
    isDemo;
    createdAt;
};
exports.BomItem = BomItem;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], BomItem.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BomItem.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BomItem.prototype, "styleId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], BomItem.prototype, "materialId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float' }),
    __metadata("design:type", Number)
], BomItem.prototype, "quantityPerUnit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 3 }),
    __metadata("design:type", Number)
], BomItem.prototype, "wastagePct", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], BomItem.prototype, "isDemo", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], BomItem.prototype, "createdAt", void 0);
exports.BomItem = BomItem = __decorate([
    (0, typeorm_1.Entity)('bom_items'),
    (0, typeorm_1.Index)(['tenantId', 'styleId', 'materialId'], { unique: true })
], BomItem);
//# sourceMappingURL=bom-item.entity.js.map