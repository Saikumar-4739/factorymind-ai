import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    list(user: AuthUser): Promise<{
        id: string;
        email: string;
        name: string;
        role: UserRole;
        department: string | null;
        isActive: boolean;
        lastLoginAt: Date | null;
        createdAt: Date;
        permissions: string[];
    }[]>;
    getRolesMatrix(): Record<UserRole, string[]>;
    create(user: AuthUser, dto: CreateUserDto): Promise<{
        id: string;
        email: string;
        name: string;
        role: UserRole;
        department: string | null;
        isActive: boolean;
    }>;
    update(user: AuthUser, id: string, dto: UpdateUserDto): Promise<{
        id: string;
        email: string;
        name: string;
        role: UserRole;
        department: string | null;
        isActive: boolean;
    }>;
}
