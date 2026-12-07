import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type OrderStatus =
  | 'PLANNED'
  | 'CUTTING'
  | 'SEWING'
  | 'WASHING'
  | 'FINISHING'
  | 'QC'
  | 'COMPLETED'
  | 'DELAYED'
  | 'ON_HOLD';

export type OrderPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

@Entity('production_orders')
@Index(['tenantId', 'orderNumber'], { unique: true })
export class ProductionOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 64 })
  orderNumber: string;

  @Column({ type: 'varchar', length: 120 })
  buyer: string;

  @Column({ type: 'varchar', length: 36 })
  styleId: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  lineId: string | null;

  // Plant unit the order belongs to (Xpparel unit code, e.g. BR / C03). Null for non-synced orders.
  @Column({ type: 'varchar', length: 32, nullable: true })
  unitCode: string | null;

  @Column({ type: 'int' })
  plannedQty: number;

  @Column({ type: 'int', default: 0 })
  completedQty: number;

  @Column({ type: 'int', default: 0 })
  defectQty: number;

  @Column({ type: 'int', default: 0 })
  reworkQty: number;

  @Column({ type: 'varchar', length: 32 })
  startDate: string; // YYYY-MM-DD

  @Column({ type: 'varchar', length: 32 })
  dueDate: string; // YYYY-MM-DD

  @Column({ type: 'varchar', length: 32, default: 'PLANNED' })
  status: OrderStatus;

  @Column({ type: 'varchar', length: 32, default: 'MEDIUM' })
  priority: OrderPriority;

  @Column({ type: 'varchar', length: 64, default: 'CUTTING' })
  currentStage: string;

  @Column({ type: 'float', default: 0 })
  efficiencyPct: number;

  @Column({ type: 'text', nullable: true })
  delayReason: string | null;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
