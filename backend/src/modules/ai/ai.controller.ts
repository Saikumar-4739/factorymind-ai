import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsOptional, IsString, IsNumber, IsBoolean, Min, Max } from 'class-validator';
import { GeminiService } from './gemini.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

class SendChatDto {
  @IsOptional()
  @IsString()
  sessionId?: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsString()
  attachmentBase64?: string;

  @IsOptional()
  @IsString()
  attachmentMimeType?: string;
}

class CreateSessionDto {
  @IsOptional()
  @IsString()
  title?: string;
}

class VoiceCommandDto {
  @IsOptional()
  @IsString()
  transcript?: string;

  @IsOptional()
  @IsString()
  sessionId?: string;
}

class UpdateAiConfigDto {
  @IsOptional()
  @IsString()
  geminiModel?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  temperature?: number;

  @IsOptional()
  @IsNumber()
  maxTokens?: number;

  @IsOptional()
  @IsString()
  geminiApiKey?: string;

  @IsOptional()
  @IsBoolean()
  clearApiKey?: boolean;

  @IsOptional()
  @IsBoolean()
  voiceEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  requireHumanApprovalForActions?: boolean;

  @IsOptional()
  @IsNumber()
  autoInsightIntervalMinutes?: number;

  @IsOptional()
  @IsString()
  customSystemInstructions?: string;
}

@Controller('ai')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AiController {
  constructor(private readonly geminiService: GeminiService) {}

  @Get('sessions')
  listSessions(@CurrentUser() user: AuthUser) {
    return this.geminiService.listSessions(user.tenantId, user.userId);
  }

  @Post('sessions')
  createSession(@CurrentUser() user: AuthUser, @Body() dto: CreateSessionDto) {
    return this.geminiService.createSession(user.tenantId, user.userId, dto.title);
  }

  @Get('sessions/:id/messages')
  getSessionMessages(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.geminiService.getSessionMessages(user.tenantId, id);
  }

  @Delete('sessions/:id')
  deleteSession(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.geminiService.deleteSession(user.tenantId, user.userId, id);
  }

  @Post('chat')
  chat(@CurrentUser() user: AuthUser, @Body() dto: SendChatDto) {
    return this.geminiService.runAssistantTurn(user, dto);
  }

  @Post('chat/stream')
  async streamChat(
    @CurrentUser() user: AuthUser,
    @Body() dto: SendChatDto,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (type: string, data: unknown) => {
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
    } catch (err: any) {
      writeEvent('error', { message: err?.message || 'AI Assistant error' });
    } finally {
      res.end();
    }
  }

  @Post('voice')
  @UseInterceptors(FileInterceptor('audio'))
  voice(
    @CurrentUser() user: AuthUser,
    @Body() dto: VoiceCommandDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.geminiService.processVoiceCommand(user, {
      transcript: dto.transcript,
      sessionId: dto.sessionId,
      audioBase64: file ? file.buffer.toString('base64') : undefined,
      audioMimeType: file?.mimetype,
    });
  }

  @Get('config')
  getConfig(@CurrentUser() user: AuthUser) {
    return this.geminiService.getPublicConfig(user.tenantId);
  }

  @Patch('config')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER)
  updateConfig(@CurrentUser() user: AuthUser, @Body() dto: UpdateAiConfigDto) {
    return this.geminiService.updateConfig(user, dto);
  }

  @Post('config/test')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER)
  testConfig(@CurrentUser() user: AuthUser) {
    return this.geminiService.testConnection(user.tenantId);
  }

  @Post('demo/reset')
  @Roles(UserRole.OWNER)
  resetDemo(@CurrentUser() user: AuthUser) {
    return this.geminiService.resetDemoData(user);
  }
}
