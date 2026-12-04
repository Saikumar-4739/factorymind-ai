import { Module } from '@nestjs/common';
import { AiToolsService } from './ai-tools.service';
import { GeminiService } from './gemini.service';
import { AiController } from './ai.controller';
import { ProductionModule } from '../production/production.module';
import { InventoryModule } from '../inventory/inventory.module';
import { IntelligenceModule } from '../intelligence/intelligence.module';

@Module({
  imports: [ProductionModule, InventoryModule, IntelligenceModule],
  controllers: [AiController],
  providers: [AiToolsService, GeminiService],
  exports: [GeminiService, AiToolsService],
})
export class AiModule {}
