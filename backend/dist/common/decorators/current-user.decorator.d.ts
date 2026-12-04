import { UserRole } from '../enums/role.enum';
export interface AuthUser {
    userId: string;
    email: string;
    name: string;
    role: UserRole;
    tenantId: string;
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
