import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type ReportType =
  | 'DAILY_PRODUCTION'
  | 'INVENTORY_STATUS'
  | 'PRODUCTION_EFFICIENCY'
  | 'PENDING_ORDERS'
  | 'MATERIAL_SHORTAGE'
  | 'EXECUTIVE_SUMMARY';

@Entity('ai_reports')
@Index(['tenantId', 'createdAt'])
export class AiReport {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 64 })
  reportType: ReportType;

  @Column({ type: 'varchar', length: 220 })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ type: 'simple-json', nullable: true })
  contentJson: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 120 })
  generatedBy: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  jobId: string | null;

  @Column({ type: 'varchar', length: 32, default: 'COMPLETED' })
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

  @Column({ type: 'varchar', length: 64, nullable: true })
  engineMode: string | null;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
