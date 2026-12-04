import { Repository } from 'typeorm';
import { User } from '../../database/entities';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class UsersService {
    private readonly userRepo;
    private readonly auditService;
    constructor(userRepo: Repository<User>, auditService: AuditService);
    list(tenantId: string): Promise<{
        id: string;
        email: string;
        name: string;
        role: import("../../common/enums/role.enum").UserRole;
        department: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        createdAt: Date;
        permissions: string[];
    }[]>;
    create(actor: AuthUser, dto: CreateUserDto): Promise<{
        id: string;
        email: string;
        name: string;
        role: import("../../common/enums/role.enum").UserRole;
        department: string | null;
        isActive: boolean;
    }>;
    update(actor: AuthUser, id: string, dto: UpdateUserDto): Promise<{
        id: string;
        email: string;
        name: string;
        role: import("../../common/enums/role.enum").UserRole;
        department: string | null;
        isActive: boolean;
    }>;
}
