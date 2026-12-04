export declare enum UserRole {
    OWNER = "OWNER",
    PRODUCTION_MANAGER = "PRODUCTION_MANAGER",
    INVENTORY_MANAGER = "INVENTORY_MANAGER",
    SUPERVISOR = "SUPERVISOR",
    VIEWER = "VIEWER"
}
export declare const ROLE_PERMISSIONS: Record<UserRole, string[]>;
