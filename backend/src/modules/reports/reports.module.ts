import { Module, DynamicModule } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ReportsService, REPORT_QUEUE_NAME } from './reports.service';
import { ReportsController } from './reports.controller';
import { ReportsProcessor } from './reports.processor';
import { ProductionModule } from '../production/production.module';
import { InventoryModule } from '../inventory/inventory.module';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { AiModule } from '../ai/ai.module';

@Module({})
export class ReportsModule {
  static register(): DynamicModule {
    const redisEnabled = process.env.REDIS_ENABLED === 'true';
    const imports: any[] = [
      ProductionModule,
      InventoryModule,
      IntelligenceModule,
      AiModule,
    ];
    const providers: any[] = [ReportsService];

    if (redisEnabled) {
      imports.push(
        BullModule.registerQueue({
          name: REPORT_QUEUE_NAME,
        }),
      );
      providers.push(ReportsProcessor);
    }

    return {
      module: ReportsModule,
      imports,
      controllers: [ReportsController],
      providers,
      exports: [ReportsService],
    };
  }
}
