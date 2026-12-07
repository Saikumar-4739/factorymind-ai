import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ProductionService } from './production.service';
import {
  CreateOrderDto,
  UpdateOrderDto,
  LogDailyProductionDto,
} from './dto/production.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

@Controller('production')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductionController {
  constructor(private readonly productionService: ProductionService) {}

  @Get('units')
  getUnits(@CurrentUser() user: AuthUser) {
    return this.productionService.getUnits(user.tenantId);
  }

  @Get('lines')
  getLines(@CurrentUser() user: AuthUser) {
    return this.productionService.getLines(user.tenantId);
  }

  @Get('styles')
  getStyles(@CurrentUser() user: AuthUser) {
    return this.productionService.getStyles(user.tenantId);
  }

  @Get('intelligence')
  getIntelligence(@CurrentUser() user: AuthUser) {
    return this.productionService.getProductionIntelligence(user.tenantId);
  }

  @Get('orders')
  getOrders(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('lineCode') lineCode?: string,
    @Query('priority') priority?: string,
    @Query('unitCode') unitCode?: string,
  ) {
    return this.productionService.getOrders(user.tenantId, {
      status,
      search,
      lineCode,
      priority,
      unitCode,
    });
  }

  @Get('orders/:id')
  getOrderDetail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.productionService.getOrderDetail(user.tenantId, id);
  }

  @Post('orders')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER)
  createOrder(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.productionService.createOrder(user, dto);
  }

  @Patch('orders/:id')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER, UserRole.SUPERVISOR)
  updateOrder(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.productionService.updateOrder(user, id, dto);
  }

  @Post('logs')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER, UserRole.SUPERVISOR)
  logDaily(@CurrentUser() user: AuthUser, @Body() dto: LogDailyProductionDto) {
    return this.productionService.logDailyProduction(user, dto);
  }
}
