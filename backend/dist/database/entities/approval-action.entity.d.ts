export declare class ApprovalAction {
    id: string;
    tenantId: string;
    actionType: 'MATERIAL_REPLENISHMENT' | 'REALLOCATE_LINE' | 'OVERTIME_APPROVAL' | 'EXPEDITE_PO';
    title: string;
    description: string;
    reasoning: string;
    payload: Record<string, unknown> | null;
    requestedBy: string;
    aiGenerated: boolean;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewedBy: string | null;
    reviewNote: string | null;
    reviewedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
