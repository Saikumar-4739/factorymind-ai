import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { IntelligenceService } from './intelligence.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

class UpdateAlertDto {
  @IsEnum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED'])
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
}

class DecideApprovalDto {
  @IsEnum(['APPROVED', 'REJECTED'])
  decision: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  reviewNote?: string;
}

@Controller('intelligence')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IntelligenceController {
  constructor(private readonly intelligenceService: IntelligenceService) {}

  @Get('dashboard')
  getDashboard(@CurrentUser() user: AuthUser) {
    return this.intelligenceService.getDashboardSummary(user.tenantId);
  }

  @Get('bottlenecks')
  getBottlenecks(@CurrentUser() user: AuthUser) {
    return this.intelligenceService.getBottlenecks(user.tenantId);
  }

  @Get('predictions')
  getPredictions(@CurrentUser() user: AuthUser) {
    return this.intelligenceService.getPredictiveInsights(user.tenantId);
  }

  @Get('alerts')
  getAlerts(@CurrentUser() user: AuthUser, @Query('status') status?: string) {
    return this.intelligenceService.getAlerts(user.tenantId, status);
  }

  @Patch('alerts/:id')
  @Roles(
    UserRole.OWNER,
    UserRole.PRODUCTION_MANAGER,
    UserRole.INVENTORY_MANAGER,
  )
  updateAlert(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateAlertDto,
  ) {
    return this.intelligenceService.updateAlertStatus(user, id, dto.status);
  }

  @Get('approvals')
  getApprovals(@CurrentUser() user: AuthUser) {
    return this.intelligenceService.getApprovals(user.tenantId);
  }

  @Post('approvals/:id/decide')
  @Roles(
    UserRole.OWNER,
    UserRole.PRODUCTION_MANAGER,
    UserRole.INVENTORY_MANAGER,
  )
  decideApproval(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: DecideApprovalDto,
  ) {
    return this.intelligenceService.decideApproval(
      user,
      id,
      dto.decision,
      dto.reviewNote,
    );
  }
}
