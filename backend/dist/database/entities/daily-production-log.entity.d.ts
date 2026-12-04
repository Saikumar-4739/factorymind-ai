export declare class DailyProductionLog {
    id: string;
    tenantId: string;
    orderId: string;
    lineId: string;
    logDate: string;
    shift: 'SHIFT_A' | 'SHIFT_B';
    plannedOutput: number;
    actualOutput: number;
    targetEfficiencyPct: number;
    actualEfficiencyPct: number;
    manpowerCount: number;
    workingMinutes: number;
    downtimeMinutes: number;
    bottleneckStation: string | null;
    defectCount: number;
    notes: string | null;
    isDemo: boolean;
    createdAt: Date;
}
