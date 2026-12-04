import { AuditService } from './audit.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
export declare class AuditController {
    private readonly auditService;
    constructor(auditService: AuditService);
    list(user: AuthUser, limit?: string): Promise<import("../../database/entities").AuditLog[]>;
}
