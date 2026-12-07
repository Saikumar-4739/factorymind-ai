import { Module } from '@nestjs/common';
import { XpparelController } from './xpparel.controller';
import { XpparelService } from './xpparel.service';
import { XpparelSyncService } from './xpparel-sync.service';

@Module({
  controllers: [XpparelController],
  providers: [XpparelService, XpparelSyncService],
})
export class XpparelModule {}
