export declare class HealthController {
    check(): {
        status: string;
        service: string;
        dbType: string;
        redisEnabled: boolean;
        timestamp: string;
    };
}
