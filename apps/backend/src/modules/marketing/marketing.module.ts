import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { MetaCapiService } from './meta-capi.service';
import { MarketingController } from './marketing.controller';

@Module({
  imports: [SettingsModule],
  providers: [MetaCapiService],
  controllers: [MarketingController],
  exports: [MetaCapiService],
})
export class MarketingModule {}
