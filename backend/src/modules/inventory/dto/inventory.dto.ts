import {
  IsString,
  IsNumber,
  IsInt,
  IsOptional,
  IsEnum,
  Min,
} from 'class-validator';
import { MaterialCategory } from '../../../database/entities/raw-material.entity';

export class CreateMaterialDto {
  @IsString()
  sku: string;

  @IsString()
  name: string;

  @IsEnum([
    'FABRIC',
    'YARN',
    'TRIM',
    'BUTTON',
    'ZIPPER',
    'THREAD',
    'LABEL',
    'PACKAGING',
  ])
  category: MaterialCategory;

  @IsString()
  unit: string;

  @IsNumber()
  @Min(0)
  currentStock: number;

  @IsNumber()
  @Min(0)
  reorderLevel: number;

  @IsNumber()
  @Min(0)
  safetyStock: number;

  @IsNumber()
  @Min(0)
  unitCost: number;

  @IsString()
  supplierName: string;

  @IsInt()
  @Min(1)
  leadTimeDays: number;
}

export class AdjustStockDto {
  @IsNumber()
  delta: number;

  @IsOptional()
  @IsString()
  reason?: string;
}
