import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { AiConfig, ChatSession, ChatMessage, Tenant } from '../../database/entities';
import { AiToolsService, ToolExecutionSource, ToolVisualPayload } from './ai-tools.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { SeedService } from '../../database/seed.service';
import { AuditService } from '../audit/audit.service';
export interface ChatResponsePayload {
    sessionId: string;
    messageId: string;
    reply: string;
    toolCalls: Array<{
        name: string;
        args?: Record<string, unknown>;
        summary?: string;
    }>;
    sources: ToolExecutionSource[];
    visuals: ToolVisualPayload;
    engineMode: string;
}
export declare class GeminiService {
    private readonly configService;
    private readonly aiConfigRepo;
    private readonly sessionRepo;
    private readonly messageRepo;
    private readonly tenantRepo;
    private readonly aiToolsService;
    private readonly seedService;
    private readonly auditService;
    private readonly logger;
    constructor(configService: ConfigService, aiConfigRepo: Repository<AiConfig>, sessionRepo: Repository<ChatSession>, messageRepo: Repository<ChatMessage>, tenantRepo: Repository<Tenant>, aiToolsService: AiToolsService, seedService: SeedService, auditService: AuditService);
    private getEncryptionSecret;
    private resolveTenantConfig;
    getPublicConfig(tenantId: string): Promise<{
        tenantId: string;
        tenantName: string;
        location: string;
        isDemoTenant: boolean;
        geminiModel: string;
        temperature: number;
        maxTokens: number;
        voiceEnabled: boolean;
        requireHumanApprovalForActions: boolean;
        autoInsightIntervalMinutes: number;
        customSystemInstructions: string;
        demoModeEnabled: boolean;
        hasApiKey: boolean;
        maskedApiKey: string;
        keySource: "TENANT" | "ENV" | "NONE";
        availableModels: string[];
    }>;
    updateConfig(actor: AuthUser, body: {
        geminiModel?: string;
        temperature?: number;
        maxTokens?: number;
        geminiApiKey?: string;
        clearApiKey?: boolean;
        voiceEnabled?: boolean;
        requireHumanApprovalForActions?: boolean;
        autoInsightIntervalMinutes?: number;
        customSystemInstructions?: string;
    }): Promise<{
        tenantId: string;
        tenantName: string;
        location: string;
        isDemoTenant: boolean;
        geminiModel: string;
        temperature: number;
        maxTokens: number;
        voiceEnabled: boolean;
        requireHumanApprovalForActions: boolean;
        autoInsightIntervalMinutes: number;
        customSystemInstructions: string;
        demoModeEnabled: boolean;
        hasApiKey: boolean;
        maskedApiKey: string;
        keySource: "TENANT" | "ENV" | "NONE";
        availableModels: string[];
    }>;
    testConnection(tenantId: string): Promise<{
        connected: boolean;
        engineMode: string;
        message: string;
        model?: undefined;
        keySource?: undefined;
        latencyMs?: undefined;
        reply?: undefined;
    } | {
        connected: boolean;
        model: string;
        keySource: "TENANT" | "ENV" | "NONE";
        latencyMs: number;
        reply: string;
        engineMode?: undefined;
        message?: undefined;
    } | {
        connected: boolean;
        model: string;
        keySource: "TENANT" | "ENV" | "NONE";
        latencyMs: number;
        message: any;
        engineMode?: undefined;
        reply?: undefined;
    }>;
    resetDemoData(actor: AuthUser): Promise<{
        success: boolean;
        message: string;
    }>;
    listSessions(tenantId: string, userId: string): Promise<ChatSession[]>;
    createSession(tenantId: string, userId: string, title?: string): Promise<ChatSession>;
    getSessionMessages(tenantId: string, sessionId: string): Promise<{
        session: ChatSession;
        messages: ChatMessage[];
    }>;
    deleteSession(tenantId: string, userId: string, sessionId: string): Promise<{
        deleted: boolean;
    }>;
    private buildSystemInstruction;
    runAssistantTurn(actor: AuthUser, input: {
        sessionId?: string;
        message: string;
        attachmentBase64?: string;
        attachmentMimeType?: string;
    }, onEvent?: (event: {
        type: string;
        data: unknown;
    }) => void): Promise<ChatResponsePayload>;
    private runDeterministicErpFallback;
    processVoiceCommand(actor: AuthUser, input: {
        transcript?: string;
        audioBase64?: string;
        audioMimeType?: string;
        sessionId?: string;
    }): Promise<{
        sessionId: string;
        messageId: string;
        reply: string;
        toolCalls: Array<{
            name: string;
            args?: Record<string, unknown>;
            summary?: string;
        }>;
        sources: ToolExecutionSource[];
        visuals: ToolVisualPayload;
        engineMode: string;
        transcript: string;
        spokenText: string;
    }>;
    generateStructuredReportJson(tenantId: string, reportType: string, erpSnapshot: Record<string, unknown>): Promise<{
        summary: string;
        structured: Record<string, unknown>;
        engineMode: string;
    }>;
}
