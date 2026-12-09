import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PartialLeadsService } from './partial-leads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { Permissions } from '../auth/decorators/rbac.decorator';
import { PartialLeadCaptureDto, PartialLeadStatus } from '@recruitment/shared';

@ApiTags('Partial / Drop-Off Leads')
@Controller('partial-leads')
export class PartialLeadsController {
  constructor(private readonly partialLeadsService: PartialLeadsService) {}

  @Post('capture')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Silently capture or update a partial / abandoned candidate lead' })
  async capture(@Body() rawBody: any, @Req() req: Request) {
    let dto: PartialLeadCaptureDto = rawBody;
    if (typeof rawBody === 'string') {
      try {
        dto = JSON.parse(rawBody);
      } catch {
        return { captured: false, reason: 'invalid_json' };
      }
    }

    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket.remoteAddress;

    return this.partialLeadsService.capturePartialLead(dto, {
      ip,
      ua: req.headers['user-agent'],
    });
  }

  @Get()
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('applications:read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List partial / drop-off leads with funnel stats for Admin/HR' })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('step') step?: number,
  ) {
    return this.partialLeadsService.findAll({ page, limit, search, status, step });
  }

  @Get('export')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('applications:read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export partial / drop-off leads to CSV' })
  async exportCsv(
    @Query('search') search: string | undefined,
    @Query('status') status: string | undefined,
    @Query('step') step: number | undefined,
    @Res() res: Response,
  ) {
    const csv = await this.partialLeadsService.exportCsv({ search, status, step });
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="drop-off-leads-${stamp}.csv"`,
    );
    res.send(`\uFEFF${csv}`);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('applications:status:update')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update partial lead follow-up status or internal notes' })
  async updateLead(
    @Param('id') id: string,
    @Body() body: { status?: PartialLeadStatus; notes?: string },
  ) {
    return this.partialLeadsService.updateLead(id, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('applications:read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a single partial lead' })
  async deleteLead(@Param('id') id: string) {
    return this.partialLeadsService.deleteLead(id);
  }

  @Post('bulk-delete')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('applications:read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bulk delete partial leads' })
  async bulkDelete(@Body('ids') ids: string[]) {
    return this.partialLeadsService.bulkDelete(ids);
  }
}
