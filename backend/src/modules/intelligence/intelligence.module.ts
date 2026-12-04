import { Module } from '@nestjs/common';
import { IntelligenceService } from './intelligence.service';
import { IntelligenceController } from './intelligence.controller';
import { ProductionModule } from '../production/production.module';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [ProductionModule, InventoryModule],
  controllers: [IntelligenceController],
  providers: [IntelligenceService],
  exports: [IntelligenceService],
})
export class IntelligenceModule {}
