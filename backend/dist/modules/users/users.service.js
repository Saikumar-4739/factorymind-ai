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
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bcrypt = require("bcryptjs");
const entities_1 = require("../../database/entities");
const audit_service_1 = require("../audit/audit.service");
const role_enum_1 = require("../../common/enums/role.enum");
let UsersService = class UsersService {
    userRepo;
    auditService;
    constructor(userRepo, auditService) {
        this.userRepo = userRepo;
        this.auditService = auditService;
    }
    async list(tenantId) {
        const users = await this.userRepo.find({
            where: { tenantId },
            order: { createdAt: 'ASC' },
        });
        return users.map((u) => ({
            id: u.id,
            email: u.email,
            name: u.name,
            role: u.role,
            department: u.department,
            isActive: u.isActive,
            lastLoginAt: u.lastLoginAt,
            createdAt: u.createdAt,
            permissions: role_enum_1.ROLE_PERMISSIONS[u.role] || [],
        }));
    }
    async create(actor, dto) {
        const email = dto.email.trim().toLowerCase();
        const exists = await this.userRepo.findOne({
            where: { tenantId: actor.tenantId, email },
        });
        if (exists) {
            throw new common_1.ConflictException('A user with this email already exists in this factory.');
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        const saved = await this.userRepo.save(this.userRepo.create({
            tenantId: actor.tenantId,
            email,
            name: dto.name.trim(),
            passwordHash,
            role: dto.role,
            department: dto.department?.trim() || null,
            isActive: true,
        }));
        await this.auditService.log({
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            userRole: actor.role,
            action: 'CREATE_USER',
            resource: 'User',
            resourceId: saved.id,
            metadata: { email: saved.email, role: saved.role },
        });
        return {
            id: saved.id,
            email: saved.email,
            name: saved.name,
            role: saved.role,
            department: saved.department,
            isActive: saved.isActive,
        };
    }
    async update(actor, id, dto) {
        const user = await this.userRepo.findOne({
            where: { id, tenantId: actor.tenantId },
        });
        if (!user)
            throw new common_1.NotFoundException('User not found');
        if (dto.name !== undefined)
            user.name = dto.name.trim();
        if (dto.role !== undefined)
            user.role = dto.role;
        if (dto.department !== undefined)
            user.department = dto.department.trim();
        if (dto.isActive !== undefined)
            user.isActive = dto.isActive;
        const updated = await this.userRepo.save(user);
        await this.auditService.log({
            tenantId: actor.tenantId,
            userId: actor.userId,
            userEmail: actor.email,
            userRole: actor.role,
            action: 'UPDATE_USER',
            resource: 'User',
            resourceId: updated.id,
            metadata: { role: updated.role, isActive: updated.isActive },
        });
        return {
            id: updated.id,
            email: updated.email,
            name: updated.name,
            role: updated.role,
            department: updated.department,
            isActive: updated.isActive,
        };
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        audit_service_1.AuditService])
], UsersService);
//# sourceMappingURL=users.service.js.map