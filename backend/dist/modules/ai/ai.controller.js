"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const class_validator_1 = require("class-validator");
const gemini_service_1 = require("./gemini.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const role_enum_1 = require("../../common/enums/role.enum");
class SendChatDto {
    sessionId;
    message;
    attachmentBase64;
    attachmentMimeType;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SendChatDto.prototype, "sessionId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SendChatDto.prototype, "message", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SendChatDto.prototype, "attachmentBase64", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SendChatDto.prototype, "attachmentMimeType", void 0);
class CreateSessionDto {
    title;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSessionDto.prototype, "title", void 0);
class VoiceCommandDto {
    transcript;
    sessionId;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], VoiceCommandDto.prototype, "transcript", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], VoiceCommandDto.prototype, "sessionId", void 0);
class UpdateAiConfigDto {
    geminiModel;
    temperature;
    maxTokens;
    geminiApiKey;
    clearApiKey;
    voiceEnabled;
    requireHumanApprovalForActions;
    autoInsightIntervalMinutes;
    customSystemInstructions;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateAiConfigDto.prototype, "geminiModel", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(1),
    __metadata("design:type", Number)
], UpdateAiConfigDto.prototype, "temperature", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateAiConfigDto.prototype, "maxTokens", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateAiConfigDto.prototype, "geminiApiKey", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateAiConfigDto.prototype, "clearApiKey", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateAiConfigDto.prototype, "voiceEnabled", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateAiConfigDto.prototype, "requireHumanApprovalForActions", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateAiConfigDto.prototype, "autoInsightIntervalMinutes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateAiConfigDto.prototype, "customSystemInstructions", void 0);
let AiController = class AiController {
    geminiService;
    constructor(geminiService) {
        this.geminiService = geminiService;
    }
    listSessions(user) {
        return this.geminiService.listSessions(user.tenantId, user.userId);
    }
    createSession(user, dto) {
        return this.geminiService.createSession(user.tenantId, user.userId, dto.title);
    }
    getSessionMessages(user, id) {
        return this.geminiService.getSessionMessages(user.tenantId, id);
    }
    deleteSession(user, id) {
        return this.geminiService.deleteSession(user.tenantId, user.userId, id);
    }
    chat(user, dto) {
        return this.geminiService.runAssistantTurn(user, dto);
    }
    async streamChat(user, dto, res) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();
        const writeEvent = (type, data) => {
            res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
        };
        try {
            const result = await this.geminiService.runAssistantTurn(user, dto, (evt) => {
                writeEvent(evt.type, evt.data);
            });
            writeEvent('done', {
                sessionId: result.sessionId,
                messageId: result.messageId,
                engineMode: result.engineMode,
                toolCalls: result.toolCalls,
            });
        }
        catch (err) {
            writeEvent('error', { message: err?.message || 'AI Assistant error' });
        }
        finally {
            res.end();
        }
    }
    voice(user, dto, file) {
        return this.geminiService.processVoiceCommand(user, {
            transcript: dto.transcript,
            sessionId: dto.sessionId,
            audioBase64: file ? file.buffer.toString('base64') : undefined,
            audioMimeType: file?.mimetype,
        });
    }
    getConfig(user) {
        return this.geminiService.getPublicConfig(user.tenantId);
    }
    updateConfig(user, dto) {
        return this.geminiService.updateConfig(user, dto);
    }
    testConfig(user) {
        return this.geminiService.testConnection(user.tenantId);
    }
    resetDemo(user) {
        return this.geminiService.resetDemoData(user);
    }
};
exports.AiController = AiController;
__decorate([
    (0, common_1.Get)('sessions'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "listSessions", null);
__decorate([
    (0, common_1.Post)('sessions'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateSessionDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "createSession", null);
__decorate([
    (0, common_1.Get)('sessions/:id/messages'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getSessionMessages", null);
__decorate([
    (0, common_1.Delete)('sessions/:id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "deleteSession", null);
__decorate([
    (0, common_1.Post)('chat'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, SendChatDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "chat", null);
__decorate([
    (0, common_1.Post)('chat/stream'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, SendChatDto, Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "streamChat", null);
__decorate([
    (0, common_1.Post)('voice'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('audio')),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, VoiceCommandDto, Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "voice", null);
__decorate([
    (0, common_1.Get)('config'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "getConfig", null);
__decorate([
    (0, common_1.Patch)('config'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateAiConfigDto]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "updateConfig", null);
__decorate([
    (0, common_1.Post)('config/test'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER, role_enum_1.UserRole.PRODUCTION_MANAGER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "testConfig", null);
__decorate([
    (0, common_1.Post)('demo/reset'),
    (0, roles_decorator_1.Roles)(role_enum_1.UserRole.OWNER),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AiController.prototype, "resetDemo", null);
exports.AiController = AiController = __decorate([
    (0, common_1.Controller)('ai'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [gemini_service_1.GeminiService])
], AiController);
//# sourceMappingURL=ai.controller.js.map