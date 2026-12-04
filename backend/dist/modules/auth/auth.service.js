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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = require("bcryptjs");
const entities_1 = require("../../database/entities");
const role_enum_1 = require("../../common/enums/role.enum");
const audit_service_1 = require("../audit/audit.service");
let AuthService = class AuthService {
    userRepo;
    tenantRepo;
    aiConfigRepo;
    jwtService;
    auditService;
    constructor(userRepo, tenantRepo, aiConfigRepo, jwtService, auditService) {
        this.userRepo = userRepo;
        this.tenantRepo = tenantRepo;
        this.aiConfigRepo = aiConfigRepo;
        this.jwtService = jwtService;
        this.auditService = auditService;
    }
    async login(dto, ipAddress) {
        const email = dto.email.trim().toLowerCase();
        let tenant = null;
        if (dto.tenantCode) {
            tenant = await this.tenantRepo.findOne({ where: { code: dto.tenantCode.trim() } });
        }
        const user = tenant
            ? await this.userRepo.findOne({ where: { email, tenantId: tenant.id } })
            : await this.userRepo.findOne({ where: { email } });
        if (!user || !user.isActive) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        const valid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!valid) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        const userTenant = tenant || (await this.tenantRepo.findOne({ where: { id: user.tenantId } }));
        user.lastLoginAt = new Date();
        await this.userRepo.save(user);
        await this.auditService.log({
            tenantId: user.tenantId,
            userId: user.id,
            userEmail: user.email,
            userRole: user.role,
            action: 'LOGIN',
            resource: 'Auth',
            ipAddress,
        });
        const token = this.jwtService.sign({
            sub: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenantId: user.tenantId,
        });
        return {
            accessToken: token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                department: user.department,
                tenantId: user.tenantId,
                permissions: role_enum_1.ROLE_PERMISSIONS[user.role] || [],
            },
            tenant: userTenant
                ? {
                    id: userTenant.id,
                    code: userTenant.code,
                    name: userTenant.name,
                    industry: userTenant.industry,
                    location: userTenant.location,
                    isDemoTenant: userTenant.isDemoTenant,
                }
                : null,
        };
    }
    async registerTenant(dto) {
        const email = dto.email.trim().toLowerCase();
        const existing = await this.userRepo.findOne({ where: { email } });
        if (existing) {
            throw new common_1.ConflictException('Email is already registered');
        }
        const slug = dto.companyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 40) +
            '-' +
            Math.floor(1000 + Math.random() * 9000);
        const tenant = await this.tenantRepo.save(this.tenantRepo.create({
            code: slug,
            name: dto.companyName.trim(),
            location: dto.location?.trim() || 'Primary Manufacturing Facility',
            isDemoTenant: false,
        }));
        const passwordHash = await bcrypt.hash(dto.password, 10);
        const owner = await this.userRepo.save(this.userRepo.create({
            tenantId: tenant.id,
            email,
            passwordHash,
            name: dto.ownerName.trim(),
            role: role_enum_1.UserRole.OWNER,
            department: 'Executive Management',
            isActive: true,
        }));
        await this.aiConfigRepo.save(this.aiConfigRepo.create({
            tenantId: tenant.id,
            geminiModel: process.env.GEMINI_DEFAULT_MODEL || 'gemini-2.5-flash',
            temperature: 0.2,
            maxTokens: 2048,
            voiceEnabled: true,
            requireHumanApprovalForActions: true,
            demoModeEnabled: false,
        }));
        const token = this.jwtService.sign({
            sub: owner.id,
            email: owner.email,
            name: owner.name,
            role: owner.role,
            tenantId: tenant.id,
        });
        return {
            accessToken: token,
            user: {
                id: owner.id,
                email: owner.email,
                name: owner.name,
                role: owner.role,
                department: owner.department,
                tenantId: tenant.id,
                permissions: role_enum_1.ROLE_PERMISSIONS[owner.role],
            },
            tenant,
        };
    }
    async getProfile(userId, tenantId) {
        const user = await this.userRepo.findOne({ where: { id: userId, tenantId } });
        if (!user)
            throw new common_1.UnauthorizedException();
        const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
        return {
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                department: user.department,
                tenantId: user.tenantId,
                permissions: role_enum_1.ROLE_PERMISSIONS[user.role] || [],
            },
            tenant,
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Tenant)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.AiConfig)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        audit_service_1.AuditService])
], AuthService);
//# sourceMappingURL=auth.service.js.map