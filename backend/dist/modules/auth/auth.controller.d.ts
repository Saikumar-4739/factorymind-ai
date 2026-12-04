import { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, RegisterTenantDto } from './dto/auth.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(dto: LoginDto, req: Request): Promise<{
        accessToken: string;
        user: {
            id: string;
            email: string;
            name: string;
            role: import("../../common/enums/role.enum").UserRole;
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
    register(dto: RegisterTenantDto): Promise<{
        accessToken: string;
        user: {
            id: string;
            email: string;
            name: string;
            role: import("../../common/enums/role.enum").UserRole;
            department: string | null;
            tenantId: string;
            permissions: string[];
        };
        tenant: import("../../database/entities").Tenant;
    }>;
    me(user: AuthUser): Promise<{
        user: {
            id: string;
            email: string;
            name: string;
            role: import("../../common/enums/role.enum").UserRole;
            department: string | null;
            tenantId: string;
            permissions: string[];
        };
        tenant: import("../../database/entities").Tenant | null;
    }>;
}
