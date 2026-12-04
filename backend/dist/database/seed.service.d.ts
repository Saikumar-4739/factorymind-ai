import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Tenant, User, ProductionLine, GarmentStyle, RawMaterial, BomItem, ProductionOrder, DailyProductionLog, MaterialConsumption, Alert, ApprovalAction, AiConfig, ChatSession, ChatMessage, AiReport } from './entities';
export declare class SeedService implements OnModuleInit {
    private readonly tenantRepo;
    private readonly userRepo;
    private readonly lineRepo;
    private readonly styleRepo;
    private readonly materialRepo;
    private readonly bomRepo;
    private readonly orderRepo;
    private readonly logRepo;
    private readonly consumptionRepo;
    private readonly alertRepo;
    private readonly approvalRepo;
    private readonly aiConfigRepo;
    private readonly chatSessionRepo;
    private readonly chatMessageRepo;
    private readonly reportRepo;
    private readonly logger;
    constructor(tenantRepo: Repository<Tenant>, userRepo: Repository<User>, lineRepo: Repository<ProductionLine>, styleRepo: Repository<GarmentStyle>, materialRepo: Repository<RawMaterial>, bomRepo: Repository<BomItem>, orderRepo: Repository<ProductionOrder>, logRepo: Repository<DailyProductionLog>, consumptionRepo: Repository<MaterialConsumption>, alertRepo: Repository<Alert>, approvalRepo: Repository<ApprovalAction>, aiConfigRepo: Repository<AiConfig>, chatSessionRepo: Repository<ChatSession>, chatMessageRepo: Repository<ChatMessage>, reportRepo: Repository<AiReport>);
    onModuleInit(): Promise<void>;
    seedInitialDemo(): Promise<Tenant>;
    resetDemoErpData(tenantId: string, ownerUserId: string): Promise<void>;
    private seedErpDataForTenant;
}
