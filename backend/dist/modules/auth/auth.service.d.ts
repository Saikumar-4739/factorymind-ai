import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { Tenant, User, AiConfig } from '../../database/entities';
import { UserRole } from '../../common/enums/role.enum';
import { LoginDto, RegisterTenantDto } from './dto/auth.dto';
import { AuditService } from '../audit/audit.service';
export declare class AuthService {
    private readonly userRepo;
    private readonly tenantRepo;
    private readonly aiConfigRepo;
    private readonly jwtService;
    private readonly auditService;
    constructor(userRepo: Repository<User>, tenantRepo: Repository<Tenant>, aiConfigRepo: Repository<AiConfig>, jwtService: JwtService, auditService: AuditService);
    login(dto: LoginDto, ipAddress?: string): Promise<{
        accessToken: string;
        user: {
            id: string;
            email: string;
            name: string;
            role: UserRole;
            department: string | null;
            tenantId: string;
            permissions: string[];
        };
        tenant: {
            id: string;
            code: string;
            name: string;
            industry: string;
            location: string;
            isDemoTenant: boolean;
        } | null;
    }>;
    registerTenant(dto: RegisterTenantDto): Promise<{
        accessToken: string;
        user: {
            id: string;
            email: string;
            name: string;
            role: UserRole;
            department: string | null;
            tenantId: string;
            permissions: string[];
        };
        tenant: Tenant;
    }>;
    getProfile(userId: string, tenantId: string): Promise<{
        user: {
            id: string;
            email: string;
            name: string;
            role: UserRole;
            department: string | null;
            tenantId: string;
            permissions: string[];
        };
        tenant: Tenant | null;
    }>;
}
