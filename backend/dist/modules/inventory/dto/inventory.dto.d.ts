import { MaterialCategory } from '../../../database/entities/raw-material.entity';
export declare class CreateMaterialDto {
    sku: string;
    name: string;
    category: MaterialCategory;
    unit: string;
    currentStock: number;
    reorderLevel: number;
    safetyStock: number;
    unitCost: number;
    supplierName: string;
    leadTimeDays: number;
}
export declare class AdjustStockDto {
    delta: number;
    reason?: string;
}
