import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';

@Entity('alerts')
@Index(['tenantId', 'status'])
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 64 })
  type:
    | 'MATERIAL_SHORTAGE'
    | 'ORDER_DELAY'
    | 'EFFICIENCY_DROP'
    | 'BOTTLENECK'
    | 'DELIVERY_RISK'
    | 'SLOW_MOVING_STOCK';

  @Column({ type: 'varchar', length: 32, default: 'MEDIUM' })
  severity: AlertSeverity;

  @Column({ type: 'varchar', length: 220 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text' })
  reasoning: string;

  @Column({ type: 'text' })
  recommendation: string;

  @Column({ type: 'varchar', length: 32, default: 'OPEN' })
  status: AlertStatus;

  @Column({ type: 'varchar', length: 64, nullable: true })
  relatedEntityType: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  relatedEntityId: string | null;

  @Column({ type: 'boolean', default: false })
  isPrediction: boolean;

  @Column({ type: 'varchar', length: 120, nullable: true })
  acknowledgedBy: string | null;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
