import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from './database/database.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ProductionModule } from './modules/production/production.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { IntelligenceModule } from './modules/intelligence/intelligence.module';
import { AiModule } from './modules/ai/ai.module';
import { ReportsModule } from './modules/reports/reports.module';
import { XpparelModule } from './modules/xpparel/xpparel.module';
import { HealthController } from './health.controller';

const redisImports =
  process.env.REDIS_ENABLED === 'true'
    ? [
        BullModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            connection: {
              host: config.get<string>('REDIS_HOST', 'localhost'),
              port: Number(config.get<string>('REDIS_PORT', '6379')),
              password: config.get<string>('REDIS_PASSWORD') || undefined,
            },
          }),
        }),
      ]
    : [];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env', '../.env'],
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get<string>('THROTTLE_TTL_MS', '60000')),
          limit: Number(config.get<string>('THROTTLE_LIMIT', '180')),
        },
      ],
    }),
    ...redisImports,
    DatabaseModule,
    AuditModule,
    AuthModule,
    UsersModule,
    ProductionModule,
    InventoryModule,
    IntelligenceModule,
    AiModule,
    ReportsModule.register(),
    XpparelModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
