export declare class ProductionLine {
    id: string;
    tenantId: string;
    code: string;
    name: string;
    department: 'CUTTING' | 'SEWING' | 'WASHING' | 'FINISHING' | 'PACKING';
    dailyCapacityUnits: number;
    operatorCount: number;
    targetEfficiencyPct: number;
    currentEfficiencyPct: number;
    supervisorName: string;
    status: 'ACTIVE' | 'MAINTENANCE' | 'BOTTLENECK';
    isDemo: boolean;
    createdAt: Date;
    updatedAt: Date;
}
