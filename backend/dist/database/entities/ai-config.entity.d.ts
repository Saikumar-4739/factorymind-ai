export declare class AiConfig {
    id: string;
    tenantId: string;
    geminiModel: string;
    temperature: number;
    maxTokens: number;
    geminiApiKeyEncrypted: string | null;
    voiceEnabled: boolean;
    requireHumanApprovalForActions: boolean;
    autoInsightIntervalMinutes: number;
    customSystemInstructions: string | null;
    demoModeEnabled: boolean;
    createdAt: Date;
    updatedAt: Date;
}
