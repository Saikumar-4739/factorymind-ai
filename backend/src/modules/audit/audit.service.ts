import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../../database/entities';

export interface AuditEntryInput {
  tenantId: string;
  userId?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async log(entry: AuditEntryInput): Promise<void> {
    try {
      const record = this.auditRepo.create({
        tenantId: entry.tenantId,
        userId: entry.userId ?? null,
        userEmail: entry.userEmail ?? null,
        userRole: entry.userRole ?? null,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId ?? null,
        metadata: entry.metadata ?? null,
        ipAddress: entry.ipAddress ?? null,
      });
      await this.auditRepo.save(record);
    } catch {
      // Never block business flow if audit write fails
    }
  }

  async findByTenant(tenantId: string, limit = 100): Promise<AuditLog[]> {
    return this.auditRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
      take: Math.min(limit, 250),
    });
  }
}
