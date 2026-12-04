import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../../database/entities';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { ROLE_PERMISSIONS } from '../../common/enums/role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly auditService: AuditService,
  ) {}

  async list(tenantId: string) {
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
      permissions: ROLE_PERMISSIONS[u.role] || [],
    }));
  }

  async create(actor: AuthUser, dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const exists = await this.userRepo.findOne({
      where: { tenantId: actor.tenantId, email },
    });
    if (exists) {
      throw new ConflictException('A user with this email already exists in this factory.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const saved = await this.userRepo.save(
      this.userRepo.create({
        tenantId: actor.tenantId,
        email,
        name: dto.name.trim(),
        passwordHash,
        role: dto.role,
        department: dto.department?.trim() || null,
        isActive: true,
      }),
    );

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

  async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
    const user = await this.userRepo.findOne({
      where: { id, tenantId: actor.tenantId },
    });
    if (!user) throw new NotFoundException('User not found');

    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.department !== undefined) user.department = dto.department.trim();
    if (dto.isActive !== undefined) user.isActive = dto.isActive;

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
}
