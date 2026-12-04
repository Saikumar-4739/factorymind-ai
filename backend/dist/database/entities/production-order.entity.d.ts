export type OrderStatus = 'PLANNED' | 'CUTTING' | 'SEWING' | 'WASHING' | 'FINISHING' | 'QC' | 'COMPLETED' | 'DELAYED' | 'ON_HOLD';
export type OrderPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export declare class ProductionOrder {
    id: string;
    tenantId: string;
    orderNumber: string;
    buyer: string;
    styleId: string;
    lineId: string | null;
    plannedQty: number;
    completedQty: number;
    defectQty: number;
    reworkQty: number;
    startDate: string;
    dueDate: string;
    status: OrderStatus;
    priority: OrderPriority;
    currentStage: string;
    efficiencyPct: number;
    delayReason: string | null;
    isDemo: boolean;
    createdAt: Date;
    updatedAt: Date;
}
