import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';
import { XpparelService } from './xpparel.service';
import { XpparelSyncService } from './xpparel-sync.service';

@Controller('xpparel')
@UseGuards(JwtAuthGuard, RolesGuard)
export class XpparelController {
  constructor(
    private readonly xpparel: XpparelService,
    private readonly sync: XpparelSyncService,
  ) {}

  @Get('status')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER)
  status() {
    return this.xpparel.status();
  }

  @Post('sync')
  @Roles(UserRole.OWNER, UserRole.PRODUCTION_MANAGER)
  runSync(@CurrentUser() user: AuthUser) {
    return this.sync.syncTenant(user.tenantId);
  }
}
