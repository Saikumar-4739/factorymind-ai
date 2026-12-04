import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('chat_messages')
@Index(['tenantId', 'sessionId', 'createdAt'])
export class ChatMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 36 })
  sessionId: string;

  @Column({ type: 'varchar', length: 24 })
  role: 'user' | 'assistant';

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'simple-json', nullable: true })
  toolCalls: Array<{ name: string; args?: Record<string, unknown>; summary?: string }> | null;

  @Column({ type: 'simple-json', nullable: true })
  sources: Array<{ module: string; label: string; recordCount?: number; dataType: 'ACTUAL' | 'PREDICTION' }> | null;

  @Column({ type: 'simple-json', nullable: true })
  visuals: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  engineMode: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
