import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('production_lines')
@Index(['tenantId', 'code'], { unique: true })
export class ProductionLine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 40 })
  code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 64 })
  department: 'CUTTING' | 'SEWING' | 'WASHING' | 'FINISHING' | 'PACKING';

  @Column({ type: 'int', default: 500 })
  dailyCapacityUnits: number;

  @Column({ type: 'int', default: 32 })
  operatorCount: number;

  @Column({ type: 'float', default: 85 })
  targetEfficiencyPct: number;

  @Column({ type: 'float', default: 80 })
  currentEfficiencyPct: number;

  @Column({ type: 'varchar', length: 120 })
  supervisorName: string;

  @Column({ type: 'varchar', length: 32, default: 'ACTIVE' })
  status: 'ACTIVE' | 'MAINTENANCE' | 'BOTTLENECK';

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
