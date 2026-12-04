import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Tenant, User, AiConfig } from '../../database/entities';
import { UserRole, ROLE_PERMISSIONS } from '../../common/enums/role.enum';
import { LoginDto, RegisterTenantDto } from './dto/auth.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Tenant) private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(AiConfig) private readonly aiConfigRepo: Repository<AiConfig>,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async login(dto: LoginDto, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    let tenant: Tenant | null = null;
    if (dto.tenantCode) {
      tenant = await this.tenantRepo.findOne({ where: { code: dto.tenantCode.trim() } });
    }

    const user = tenant
      ? await this.userRepo.findOne({ where: { email, tenantId: tenant.id } })
      : await this.userRepo.findOne({ where: { email } });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const userTenant =
      tenant || (await this.tenantRepo.findOne({ where: { id: user.tenantId } }));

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
        permissions: ROLE_PERMISSIONS[user.role] || [],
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

  async registerTenant(dto: RegisterTenantDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const slug =
      dto.companyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) +
      '-' +
      Math.floor(1000 + Math.random() * 9000);

    const tenant = await this.tenantRepo.save(
      this.tenantRepo.create({
        code: slug,
        name: dto.companyName.trim(),
        location: dto.location?.trim() || 'Primary Manufacturing Facility',
        isDemoTenant: false,
      }),
    );

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const owner = await this.userRepo.save(
      this.userRepo.create({
        tenantId: tenant.id,
        email,
        passwordHash,
        name: dto.ownerName.trim(),
        role: UserRole.OWNER,
        department: 'Executive Management',
        isActive: true,
      }),
    );

    await this.aiConfigRepo.save(
      this.aiConfigRepo.create({
        tenantId: tenant.id,
        geminiModel: process.env.GEMINI_DEFAULT_MODEL || 'gemini-2.5-flash',
        temperature: 0.2,
        maxTokens: 2048,
        voiceEnabled: true,
        requireHumanApprovalForActions: true,
        demoModeEnabled: false,
      }),
    );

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
        permissions: ROLE_PERMISSIONS[owner.role],
      },
      tenant,
    };
  }

  async getProfile(userId: string, tenantId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId, tenantId } });
    if (!user) throw new UnauthorizedException();
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        department: user.department,
        tenantId: user.tenantId,
        permissions: ROLE_PERMISSIONS[user.role] || [],
      },
      tenant,
    };
  }
}
