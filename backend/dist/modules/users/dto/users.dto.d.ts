import { UserRole } from '../../../common/enums/role.enum';
export declare class CreateUserDto {
    email: string;
    name: string;
    password: string;
    role: UserRole;
    department?: string;
}
export declare class UpdateUserDto {
    name?: string;
    role?: UserRole;
    department?: string;
    isActive?: boolean;
}
