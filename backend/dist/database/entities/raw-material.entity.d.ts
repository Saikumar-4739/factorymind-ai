export type MaterialCategory = 'FABRIC' | 'YARN' | 'TRIM' | 'BUTTON' | 'ZIPPER' | 'THREAD' | 'LABEL' | 'PACKAGING';
export declare class RawMaterial {
    id: string;
    tenantId: string;
    sku: string;
    name: string;
    category: MaterialCategory;
    unit: string;
    currentStock: number;
    reservedStock: number;
    reorderLevel: number;
    safetyStock: number;
    unitCost: number;
    supplierName: string;
    leadTimeDays: number;
    lastMovementDate: Date | null;
    monthlyAvgConsumption: number;
    isDemo: boolean;
    createdAt: Date;
    updatedAt: Date;
}
