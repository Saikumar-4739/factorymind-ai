export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export declare class Alert {
    id: string;
    tenantId: string;
    type: 'MATERIAL_SHORTAGE' | 'ORDER_DELAY' | 'EFFICIENCY_DROP' | 'BOTTLENECK' | 'DELIVERY_RISK' | 'SLOW_MOVING_STOCK';
    severity: AlertSeverity;
    title: string;
    description: string;
    reasoning: string;
    recommendation: string;
    status: AlertStatus;
    relatedEntityType: string | null;
    relatedEntityId: string | null;
    isPrediction: boolean;
    acknowledgedBy: string | null;
    isDemo: boolean;
    createdAt: Date;
    updatedAt: Date;
}
