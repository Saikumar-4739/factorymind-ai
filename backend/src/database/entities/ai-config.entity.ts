import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('ai_configs')
@Index(['tenantId'], { unique: true })
export class AiConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 80, default: 'gemini-2.5-flash' })
  geminiModel: string;

  @Column({ type: 'float', default: 0.2 })
  temperature: number;

  @Column({ type: 'int', default: 2048 })
  maxTokens: number;

  @Column({ type: 'text', nullable: true })
  geminiApiKeyEncrypted: string | null;

  @Column({ type: 'boolean', default: true })
  voiceEnabled: boolean;

  @Column({ type: 'boolean', default: true })
  requireHumanApprovalForActions: boolean;

  @Column({ type: 'int', default: 15 })
  autoInsightIntervalMinutes: number;

  @Column({ type: 'text', nullable: true })
  customSystemInstructions: string | null;

  @Column({ type: 'boolean', default: true })
  demoModeEnabled: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
