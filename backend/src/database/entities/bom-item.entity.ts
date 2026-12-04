import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('bom_items')
@Index(['tenantId', 'styleId', 'materialId'], { unique: true })
export class BomItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 36 })
  styleId: string;

  @Column({ type: 'varchar', length: 36 })
  materialId: string;

  @Column({ type: 'float' })
  quantityPerUnit: number;

  @Column({ type: 'float', default: 3 })
  wastagePct: number;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
