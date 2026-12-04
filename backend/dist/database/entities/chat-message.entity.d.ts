export declare class ChatMessage {
    id: string;
    tenantId: string;
    sessionId: string;
    role: 'user' | 'assistant';
    content: string;
    toolCalls: Array<{
        name: string;
        args?: Record<string, unknown>;
        summary?: string;
    }> | null;
    sources: Array<{
        module: string;
        label: string;
        recordCount?: number;
        dataType: 'ACTUAL' | 'PREDICTION';
    }> | null;
    visuals: Record<string, unknown> | null;
    engineMode: string | null;
    createdAt: Date;
}
