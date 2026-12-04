import { Response } from 'express';
import { GeminiService } from './gemini.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
declare class SendChatDto {
    sessionId?: string;
    message: string;
    attachmentBase64?: string;
    attachmentMimeType?: string;
}
declare class CreateSessionDto {
    title?: string;
}
declare class VoiceCommandDto {
    transcript?: string;
    sessionId?: string;
}
declare class UpdateAiConfigDto {
    geminiModel?: string;
    temperature?: number;
    maxTokens?: number;
    geminiApiKey?: string;
    clearApiKey?: boolean;
    voiceEnabled?: boolean;
    requireHumanApprovalForActions?: boolean;
    autoInsightIntervalMinutes?: number;
    customSystemInstructions?: string;
}
export declare class AiController {
    private readonly geminiService;
    constructor(geminiService: GeminiService);
    listSessions(user: AuthUser): Promise<import("../../database/entities").ChatSession[]>;
    createSession(user: AuthUser, dto: CreateSessionDto): Promise<import("../../database/entities").ChatSession>;
    getSessionMessages(user: AuthUser, id: string): Promise<{
        session: import("../../database/entities").ChatSession;
        messages: import("../../database/entities").ChatMessage[];
    }>;
    deleteSession(user: AuthUser, id: string): Promise<{
        deleted: boolean;
    }>;
    chat(user: AuthUser, dto: SendChatDto): Promise<import("./gemini.service").ChatResponsePayload>;
    streamChat(user: AuthUser, dto: SendChatDto, res: Response): Promise<void>;
    voice(user: AuthUser, dto: VoiceCommandDto, file?: Express.Multer.File): Promise<{
        sessionId: string;
        messageId: string;
        reply: string;
        toolCalls: Array<{
            name: string;
            args?: Record<string, unknown>;
            summary?: string;
        }>;
        sources: import("./ai-tools.service").ToolExecutionSource[];
        visuals: import("./ai-tools.service").ToolVisualPayload;
        engineMode: string;
        transcript: string;
        spokenText: string;
    }>;
    getConfig(user: AuthUser): Promise<{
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
    updateConfig(user: AuthUser, dto: UpdateAiConfigDto): Promise<{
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
    testConfig(user: AuthUser): Promise<{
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
    resetDemo(user: AuthUser): Promise<{
        success: boolean;
        message: string;
    }>;
}
export {};
