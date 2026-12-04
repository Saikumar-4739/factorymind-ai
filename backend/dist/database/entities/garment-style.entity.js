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
exports.GarmentStyle = void 0;
const typeorm_1 = require("typeorm");
let GarmentStyle = class GarmentStyle {
    id;
    tenantId;
    styleCode;
    name;
    category;
    buyer;
    smv;
    unitFobPrice;
    isDemo;
    createdAt;
    updatedAt;
};
exports.GarmentStyle = GarmentStyle;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], GarmentStyle.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 36 }),
    __metadata("design:type", String)
], GarmentStyle.prototype, "tenantId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64 }),
    __metadata("design:type", String)
], GarmentStyle.prototype, "styleCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 180 }),
    __metadata("design:type", String)
], GarmentStyle.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80 }),
    __metadata("design:type", String)
], GarmentStyle.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], GarmentStyle.prototype, "buyer", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 18.5 }),
    __metadata("design:type", Number)
], GarmentStyle.prototype, "smv", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'float', default: 12.0 }),
    __metadata("design:type", Number)
], GarmentStyle.prototype, "unitFobPrice", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], GarmentStyle.prototype, "isDemo", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], GarmentStyle.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], GarmentStyle.prototype, "updatedAt", void 0);
exports.GarmentStyle = GarmentStyle = __decorate([
    (0, typeorm_1.Entity)('garment_styles'),
    (0, typeorm_1.Index)(['tenantId', 'styleCode'], { unique: true })
], GarmentStyle);
//# sourceMappingURL=garment-style.entity.js.map