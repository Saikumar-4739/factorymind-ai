import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { IsEnum } from 'class-validator';
import { ReportsService } from './reports.service';
import { ReportType } from '../../database/entities';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

class GenerateReportDto {
  @IsEnum([
    'DAILY_PRODUCTION',
    'INVENTORY_STATUS',
    'PRODUCTION_EFFICIENCY',
    'PENDING_ORDERS',
    'MATERIAL_SHORTAGE',
    'EXECUTIVE_SUMMARY',
  ])
  reportType: ReportType;
}

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.reportsService.listReports(user.tenantId);
  }

  @Get(':id')
  getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reportsService.getReport(user.tenantId, id);
  }

  @Post('generate')
  @Roles(
    UserRole.OWNER,
    UserRole.PRODUCTION_MANAGER,
    UserRole.INVENTORY_MANAGER,
  )
  generate(@CurrentUser() user: AuthUser, @Body() dto: GenerateReportDto) {
    return this.reportsService.requestReport(user, dto.reportType);
  }
}
