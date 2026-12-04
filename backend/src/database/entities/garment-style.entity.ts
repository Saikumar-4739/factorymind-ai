import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('garment_styles')
@Index(['tenantId', 'styleCode'], { unique: true })
export class GarmentStyle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  tenantId: string;

  @Column({ type: 'varchar', length: 64 })
  styleCode: string;

  @Column({ type: 'varchar', length: 180 })
  name: string;

  @Column({ type: 'varchar', length: 80 })
  category: string;

  @Column({ type: 'varchar', length: 120 })
  buyer: string;

  @Column({ type: 'float', default: 18.5 })
  smv: number; // Standard Minute Value per garment

  @Column({ type: 'float', default: 12.0 })
  unitFobPrice: number;

  @Column({ type: 'boolean', default: true })
  isDemo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
