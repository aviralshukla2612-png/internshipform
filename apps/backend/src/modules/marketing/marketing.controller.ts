import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MetaCapiService } from './meta-capi.service';
import { SettingsService } from '../settings/settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { Permissions } from '../auth/decorators/rbac.decorator';

@ApiTags('Marketing, Meta Pixel & Conversions API (CAPI)')
@Controller('marketing')
export class MarketingController {
  constructor(
    private readonly metaCapiService: MetaCapiService,
    private readonly settingsService: SettingsService,
  ) {}

  // Public safe config (never exposes CAPI Access Token)
  @Get('config')
  @ApiOperation({ summary: 'Get public marketing, Pixel, SEO verification, and analytics IDs' })
  async getPublicConfig() {
    return this.settingsService.getPublicMarketingConfig();
  }

  // Public lightweight web funnel CAPI relay (PageView, ViewContent, StartApplication)
  @Post('events')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Relay browser funnel event to Meta Conversions API with event_id deduplication' })
  async relayWebEvent(@Body() body: any, @Req() req: Request) {
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress;

    return this.metaCapiService.fireWebRelayEvent(
      {
        eventName: typeof body?.eventName === 'string' ? body.eventName : '',
        eventId: typeof body?.eventId === 'string' ? body.eventId : undefined,
        sourceUrl: typeof body?.sourceUrl === 'string' ? body.sourceUrl : undefined,
        fbp: typeof body?.fbp === 'string' ? body.fbp : undefined,
        fbc: typeof body?.fbc === 'string' ? body.fbc : undefined,
        fbclid: typeof body?.fbclid === 'string' ? body.fbclid : undefined,
        phone: typeof body?.phone === 'string' ? body.phone : undefined,
        customData:
          body?.customData && typeof body.customData === 'object' ? body.customData : undefined,
      },
      {
        ip,
        ua: req.headers['user-agent'],
        fbpCookie: req.cookies?._fbp,
        fbcCookie: req.cookies?._fbc,
      },
    );
  }

  // Admin: Meta CAPI Health Summary
  @Get('health')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('marketing:logs:read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Meta CAPI delivery health stats and setup checklist' })
  async getHealth() {
    return this.metaCapiService.getHealthSummary();
  }

  // Admin: Meta CAPI Signal Delivery Logs
  @Get('signals')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('marketing:logs:read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List Meta CAPI conversion signal delivery logs' })
  async getSignals(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('eventName') eventName?: string,
    @Query('deliveryStatus') deliveryStatus?: string,
    @Query('source') source?: string,
  ) {
    return this.metaCapiService.getSignalLogs({
      page,
      limit,
      eventName,
      deliveryStatus,
      source,
    });
  }

  // Admin: 1-Click Live Test Signal
  @Post('test-signal')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('marketing:manage')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send a live Meta CAPI test event and return immediate Graph API response' })
  async sendTestSignal(@Body() body: any, @Req() req: Request) {
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress;

    return this.metaCapiService.sendTestSignal({
      eventName: typeof body?.eventName === 'string' ? body.eventName : undefined,
      testEventCode: typeof body?.testEventCode === 'string' ? body.testEventCode : undefined,
      clientIp: ip,
      clientUserAgent: req.headers['user-agent'],
    });
  }

  // Admin: Retry a Failed / Skipped Signal
  @Post('signals/:id/retry')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Permissions('marketing:manage')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Retry a failed or skipped Meta CAPI signal using its stored hashed payload' })
  async retrySignal(@Param('id') id: string) {
    return this.metaCapiService.retrySignal(id);
  }
}
