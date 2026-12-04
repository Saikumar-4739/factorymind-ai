"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLE_PERMISSIONS = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole["OWNER"] = "OWNER";
    UserRole["PRODUCTION_MANAGER"] = "PRODUCTION_MANAGER";
    UserRole["INVENTORY_MANAGER"] = "INVENTORY_MANAGER";
    UserRole["SUPERVISOR"] = "SUPERVISOR";
    UserRole["VIEWER"] = "VIEWER";
})(UserRole || (exports.UserRole = UserRole = {}));
exports.ROLE_PERMISSIONS = {
    [UserRole.OWNER]: [
        'dashboard:read',
        'ai:chat',
        'ai:voice',
        'ai:config',
        'production:read',
        'production:write',
        'inventory:read',
        'inventory:write',
        'reports:read',
        'reports:generate',
        'alerts:read',
        'alerts:manage',
        'approvals:decide',
        'users:manage',
        'audit:read',
    ],
    [UserRole.PRODUCTION_MANAGER]: [
        'dashboard:read',
        'ai:chat',
        'ai:voice',
        'production:read',
        'production:write',
        'inventory:read',
        'reports:read',
        'reports:generate',
        'alerts:read',
        'alerts:manage',
        'approvals:decide',
        'audit:read',
    ],
    [UserRole.INVENTORY_MANAGER]: [
        'dashboard:read',
        'ai:chat',
        'ai:voice',
        'production:read',
        'inventory:read',
        'inventory:write',
        'reports:read',
        'reports:generate',
        'alerts:read',
        'alerts:manage',
        'approvals:decide',
    ],
    [UserRole.SUPERVISOR]: [
        'dashboard:read',
        'ai:chat',
        'ai:voice',
        'production:read',
        'production:write',
        'inventory:read',
        'reports:read',
        'alerts:read',
    ],
    [UserRole.VIEWER]: [
        'dashboard:read',
        'ai:chat',
        'production:read',
        'inventory:read',
        'reports:read',
        'alerts:read',
    ],
};
//# sourceMappingURL=role.enum.js.map