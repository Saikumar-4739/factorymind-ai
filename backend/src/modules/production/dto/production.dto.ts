import {
  IsString,
  IsInt,
  IsOptional,
  IsEnum,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { OrderPriority, OrderStatus } from '../../../database/entities/production-order.entity';

export class CreateOrderDto {
  @IsString()
  orderNumber: string;

  @IsString()
  buyer: string;

  @IsString()
  styleId: string;

  @IsOptional()
  @IsString()
  lineId?: string;

  @IsInt()
  @Min(1)
  plannedQty: number;

  @IsString()
  startDate: string;

  @IsString()
  dueDate: string;

  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: OrderPriority;
}

export class UpdateOrderDto {
  @IsOptional()
  @IsString()
  lineId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  completedQty?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  defectQty?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  reworkQty?: number;

  @IsOptional()
  @IsEnum([
    'PLANNED',
    'CUTTING',
    'SEWING',
    'WASHING',
    'FINISHING',
    'QC',
    'COMPLETED',
    'DELAYED',
    'ON_HOLD',
  ])
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
  priority?: OrderPriority;

  @IsOptional()
  @IsString()
  currentStage?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(150)
  efficiencyPct?: number;

  @IsOptional()
  @IsString()
  delayReason?: string;
}

export class LogDailyProductionDto {
  @IsString()
  orderId: string;

  @IsString()
  lineId: string;

  @IsString()
  logDate: string;

  @IsEnum(['SHIFT_A', 'SHIFT_B'])
  shift: 'SHIFT_A' | 'SHIFT_B';

  @IsInt()
  @Min(1)
  plannedOutput: number;

  @IsInt()
  @Min(0)
  actualOutput: number;

  @IsOptional()
  @IsNumber()
  actualEfficiencyPct?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  manpowerCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  downtimeMinutes?: number;

  @IsOptional()
  @IsString()
  bottleneckStation?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  defectCount?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
