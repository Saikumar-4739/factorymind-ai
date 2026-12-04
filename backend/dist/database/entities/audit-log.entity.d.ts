export declare class AuditLog {
    id: string;
    tenantId: string;
    userId: string | null;
    userEmail: string | null;
    userRole: string | null;
    action: string;
    resource: string;
    resourceId: string | null;
    metadata: Record<string, unknown> | null;
    ipAddress: string | null;
    createdAt: Date;
}
