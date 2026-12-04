import { OrderPriority, OrderStatus } from '../../../database/entities/production-order.entity';
export declare class CreateOrderDto {
    orderNumber: string;
    buyer: string;
    styleId: string;
    lineId?: string;
    plannedQty: number;
    startDate: string;
    dueDate: string;
    priority?: OrderPriority;
}
export declare class UpdateOrderDto {
    lineId?: string;
    completedQty?: number;
    defectQty?: number;
    reworkQty?: number;
    status?: OrderStatus;
    priority?: OrderPriority;
    currentStage?: string;
    efficiencyPct?: number;
    delayReason?: string;
}
export declare class LogDailyProductionDto {
    orderId: string;
    lineId: string;
    logDate: string;
    shift: 'SHIFT_A' | 'SHIFT_B';
    plannedOutput: number;
    actualOutput: number;
    actualEfficiencyPct?: number;
    manpowerCount?: number;
    downtimeMinutes?: number;
    bottleneckStation?: string;
    defectCount?: number;
    notes?: string;
}
