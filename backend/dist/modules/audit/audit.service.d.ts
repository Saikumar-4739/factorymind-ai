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
export declare class AuditService {
    private readonly auditRepo;
    constructor(auditRepo: Repository<AuditLog>);
    log(entry: AuditEntryInput): Promise<void>;
    findByTenant(tenantId: string, limit?: number): Promise<AuditLog[]>;
}
