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
import { InventoryService } from './inventory.service';
import { CreateMaterialDto, AdjustStockDto } from './dto/inventory.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('materials')
  getMaterials(
    @CurrentUser() user: AuthUser,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.inventoryService.getMaterials(user.tenantId, { category, search });
  }

  @Post('materials')
  @Roles(UserRole.OWNER, UserRole.INVENTORY_MANAGER)
  createMaterial(@CurrentUser() user: AuthUser, @Body() dto: CreateMaterialDto) {
    return this.inventoryService.createMaterial(user, dto);
  }

  @Patch('materials/:id/adjust')
  @Roles(UserRole.OWNER, UserRole.INVENTORY_MANAGER)
  adjustStock(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.adjustStock(user, id, dto);
  }

  @Get('shortages')
  getShortages(@CurrentUser() user: AuthUser) {
    return this.inventoryService.getShortageAnalysis(user.tenantId);
  }

  @Get('slow-moving')
  getSlowMoving(@CurrentUser() user: AuthUser) {
    return this.inventoryService.getSlowMovingInventory(user.tenantId);
  }

  @Get('consumption')
  getConsumption(@CurrentUser() user: AuthUser) {
    return this.inventoryService.getConsumptionAnalytics(user.tenantId);
  }
}
