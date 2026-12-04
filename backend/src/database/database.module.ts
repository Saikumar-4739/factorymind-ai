import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import {
  Tenant,
  User,
  AuditLog,
  ProductionLine,
  GarmentStyle,
  RawMaterial,
  BomItem,
  ProductionOrder,
  DailyProductionLog,
  MaterialConsumption,
  Alert,
  ApprovalAction,
  ChatSession,
  ChatMessage,
  AiReport,
  AiConfig,
} from './entities';
import { SeedService } from './seed.service';

export const ALL_ENTITIES = [
  Tenant,
  User,
  AuditLog,
  ProductionLine,
  GarmentStyle,
  RawMaterial,
  BomItem,
  ProductionOrder,
  DailyProductionLog,
  MaterialConsumption,
  Alert,
  ApprovalAction,
  ChatSession,
  ChatMessage,
  AiReport,
  AiConfig,
];

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbType = config.get<string>('DB_TYPE', 'mysql');
        if (dbType === 'sqljs') {
          const sqlitePath = path.resolve(
            config.get<string>('DB_SQLITE_PATH', './data/factorymind.sqlite'),
          );
          const dir = path.dirname(sqlitePath);
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
          return {
            type: 'sqljs' as const,
            location: sqlitePath,
            autoSave: true,
            entities: ALL_ENTITIES,
            synchronize: true,
          };
        }
        if (dbType === 'postgres') {
          return {
            type: 'postgres' as const,
            url: config.get<string>('DATABASE_URL'),
            ssl: { rejectUnauthorized: false },
            entities: ALL_ENTITIES,
            synchronize: true,
          };
        }
        return {
          type: 'mysql' as const,
          host: config.get<string>('DB_HOST', 'localhost'),
          port: Number(config.get<string>('DB_PORT', '3306')),
          username: config.get<string>('DB_USERNAME', 'factorymind'),
          password: config.get<string>('DB_PASSWORD', 'factorymind_secret'),
          database: config.get<string>('DB_NAME', 'factorymind_ai'),
          entities: ALL_ENTITIES,
          synchronize: config.get<string>('NODE_ENV') !== 'production',
          charset: 'utf8mb4',
        };
      },
    }),
    TypeOrmModule.forFeature(ALL_ENTITIES),
  ],
  providers: [SeedService],
  exports: [TypeOrmModule, SeedService],
})
export class DatabaseModule {}
