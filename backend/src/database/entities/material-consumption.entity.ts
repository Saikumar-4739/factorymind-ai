import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('material_consumptions')
@Index(['tenantId', 'recordedDate'])
export class MaterialConsumption {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 36 })
  orderId: string;

  @Column({ type: 'varchar', length: 36 })
  materialId: string;

  @Column({ type: 'float' })
  plannedQty: number;

  @Column({ type: 'float' })
  actualQty: number;

  @Column({ type: 'varchar', length: 32 })
  recordedDate: string;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
