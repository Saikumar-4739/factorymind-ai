import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type MaterialCategory =
  | 'FABRIC'
  | 'YARN'
  | 'TRIM'
  | 'BUTTON'
  | 'ZIPPER'
  | 'THREAD'
  | 'LABEL'
  | 'PACKAGING';

@Entity('raw_materials')
@Index(['tenantId', 'sku'], { unique: true })
export class RawMaterial {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 64 })
  sku: string;

  @Column({ type: 'varchar', length: 180 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  category: MaterialCategory;

  @Column({ type: 'varchar', length: 32 })
  unit: string; // meters, kg, pcs, cones

  @Column({ type: 'float', default: 0 })
  currentStock: number;

  @Column({ type: 'float', default: 0 })
  reservedStock: number;

  @Column({ type: 'float', default: 0 })
  reorderLevel: number;

  @Column({ type: 'float', default: 0 })
  safetyStock: number;

  @Column({ type: 'float', default: 1 })
  unitCost: number;

  @Column({ type: 'varchar', length: 150 })
  supplierName: string;

  @Column({ type: 'int', default: 7 })
  leadTimeDays: number;

  @Column({ type: 'datetime', nullable: true })
  lastMovementDate: Date | null;

  @Column({ type: 'float', default: 0 })
  monthlyAvgConsumption: number;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
