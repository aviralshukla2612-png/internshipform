import { Module } from '@nestjs/common';
import { PartialLeadsController } from './partial-leads.controller';
import { PartialLeadsService } from './partial-leads.service';

@Module({
  controllers: [PartialLeadsController],
  providers: [PartialLeadsService],
  exports: [PartialLeadsService],
})
export class PartialLeadsModule {}
