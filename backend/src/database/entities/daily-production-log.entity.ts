import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('daily_production_logs')
@Index(['tenantId', 'logDate'])
export class DailyProductionLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 36 })
  orderId: string;

  @Column({ type: 'varchar', length: 36 })
  lineId: string;

  @Column({ type: 'varchar', length: 32 })
  logDate: string; // YYYY-MM-DD

  @Column({ type: 'varchar', length: 32, default: 'SHIFT_A' })
  shift: 'SHIFT_A' | 'SHIFT_B';

  @Column({ type: 'int' })
  plannedOutput: number;

  @Column({ type: 'int' })
  actualOutput: number;

  @Column({ type: 'float', default: 85 })
  targetEfficiencyPct: number;

  @Column({ type: 'float', default: 78 })
  actualEfficiencyPct: number;

  @Column({ type: 'int', default: 30 })
  manpowerCount: number;

  @Column({ type: 'int', default: 480 })
  workingMinutes: number;

  @Column({ type: 'int', default: 0 })
  downtimeMinutes: number;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bottleneckStation: string | null;

  @Column({ type: 'int', default: 0 })
  defectCount: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
