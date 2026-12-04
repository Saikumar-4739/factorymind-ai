import { UserRole } from '../../common/enums/role.enum';
export declare class User {
    id: string;
    tenantId: string;
    email: string;
    passwordHash: string;
    name: string;
    role: UserRole;
    department: string | null;
    isActive: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
