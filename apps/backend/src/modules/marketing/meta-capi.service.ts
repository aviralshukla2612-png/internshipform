import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { ApplicationStatus, MetaCapiDeliveryStatus } from '@recruitment/shared';

const ALLOWED_WEB_RELAY_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'StartApplication',
]);

export interface MetaCapiUserInput {
  email?: string | null;
  phone?: string | null;
  fullName?: string | null;
  dateOfBirth?: Date | string | null;
  gender?: string | null;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
  country?: string | null;
  externalId?: string | null;
  clientIp?: string | null;
  clientUserAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  fbclid?: string | null;
}

export interface DispatchCapiEventInput {
  eventName: string;
  eventId?: string;
  source: 'WEB_RELAY' | 'APPLICATION_SUBMIT' | 'CRM_STATUS' | 'ADMIN_TEST';
  actionSource?: 'website' | 'system_generated';
  eventSourceUrl?: string;
  applicationId?: string;
  userData?: MetaCapiUserInput;
  customData?: Record<string, unknown>;
  overrideTestEventCode?: string;
  forceTestEvent?: boolean;
}

@Injectable()
export class MetaCapiService {
  private readonly logger = new Logger(MetaCapiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
  ) {}

  private sha256(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  private hashNormalized(value?: string | null): string | undefined {
    if (!value) return undefined;
    const clean = value.trim().toLowerCase();
    if (!clean || clean === 'n/a') return undefined;
    return this.sha256(clean);
  }

  private hashPhone(rawPhone?: string | null): string | undefined {
    if (!rawPhone) return undefined;
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length < 10) return undefined;
    // Normalize 10-digit Indian numbers to E.164 digits-only format (91XXXXXXXXXX)
    const normalized = digits.length === 10 ? `91${digits}` : digits;
    return this.sha256(normalized);
  }

  private hashDob(dob?: Date | string | null): string | undefined {
    if (!dob) return undefined;
    const d = dob instanceof Date ? dob : new Date(dob);
    if (isNaN(d.getTime())) return undefined;
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return this.sha256(`${yyyy}${mm}${dd}`);
  }

  private hashGender(gender?: string | null): string | undefined {
    if (!gender) return undefined;
    const g = gender.toUpperCase();
    if (g === 'MALE' || g === 'M') return this.sha256('m');
    if (g === 'FEMALE' || g === 'F') return this.sha256('f');
    return undefined;
  }

  private normalizeIp(ip?: string | null): string | undefined {
    if (!ip) return undefined;
    const first = ip.split(',')[0].trim();
    if (!first) return undefined;
    return first.replace(/^::ffff:/i, '');
  }

  private buildFbc(fbc?: string | null, fbclid?: string | null): string | undefined {
    if (fbc && fbc.trim().startsWith('fb.')) {
      return fbc.trim();
    }
    if (fbclid && fbclid.trim()) {
      return `fb.1.${Date.now()}.${fbclid.trim()}`;
    }
    return undefined;
  }

  private buildUserData(input?: MetaCapiUserInput): {
    userData: Record<string, unknown>;
    matchedFields: Record<string, boolean>;
  } {
    const userData: Record<string, unknown> = {};
    const matchedFields: Record<string, boolean> = {
      em: false,
      ph: false,
      fn: false,
      ln: false,
      db: false,
      ge: false,
      ct: false,
      country: false,
      external_id: false,
      fbp: false,
      fbc: false,
      ip: false,
      ua: false,
    };

    if (!input) {
      return { userData, matchedFields };
    }

    const em = this.hashNormalized(input.email);
    if (em) {
      userData.em = [em];
      matchedFields.em = true;
    }

    const ph = this.hashPhone(input.phone);
    if (ph) {
      userData.ph = [ph];
      matchedFields.ph = true;
    }

    if (input.fullName && input.fullName.trim()) {
      const parts = input.fullName.trim().split(/\s+/);
      const fn = this.hashNormalized(parts[0]);
      if (fn) {
        userData.fn = [fn];
        matchedFields.fn = true;
      }
      if (parts.length > 1) {
        const ln = this.hashNormalized(parts.slice(1).join(' '));
        if (ln) {
          userData.ln = [ln];
          matchedFields.ln = true;
        }
      }
    }

    const db = this.hashDob(input.dateOfBirth);
    if (db) {
      userData.db = [db];
      matchedFields.db = true;
    }

    const ge = this.hashGender(input.gender);
    if (ge) {
      userData.ge = [ge];
      matchedFields.ge = true;
    }

    const ct = this.hashNormalized(input.city);
    if (ct) {
      userData.ct = [ct];
      matchedFields.ct = true;
    }

    const st = this.hashNormalized(input.state);
    if (st) {
      userData.st = [st];
    }

    const zp = this.hashNormalized(input.pinCode && input.pinCode !== '000000' ? input.pinCode : undefined);
    if (zp) {
      userData.zp = [zp];
    }

    const country = this.hashNormalized(input.country || 'in');
    if (country) {
      userData.country = [country];
      matchedFields.country = true;
    }

    const externalId = this.hashNormalized(input.externalId);
    if (externalId) {
      userData.external_id = [externalId];
      matchedFields.external_id = true;
    }

    const ip = this.normalizeIp(input.clientIp);
    if (ip) {
      userData.client_ip_address = ip;
      matchedFields.ip = true;
    }

    if (input.clientUserAgent && input.clientUserAgent.trim()) {
      userData.client_user_agent = input.clientUserAgent.trim();
      matchedFields.ua = true;
    }

    if (input.fbp && input.fbp.trim()) {
      userData.fbp = input.fbp.trim();
      matchedFields.fbp = true;
    }

    const fbc = this.buildFbc(input.fbc, input.fbclid);
    if (fbc) {
      userData.fbc = fbc;
      matchedFields.fbc = true;
    }

    return { userData, matchedFields };
  }

  private async postToMetaGraph(
    pixelId: string,
    accessToken: string,
    apiVersion: string,
    payload: Record<string, unknown>,
  ): Promise<{
    ok: boolean;
    httpStatus: number;
    eventsReceived?: number;
    fbTraceId?: string;
    responseBody: unknown;
    errorMessage?: string;
  }> {
    const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(pixelId)}/events`;

    const attempt = async () => {
      const res = await axios.post(endpoint, payload, {
        params: { access_token: accessToken },
        headers: { 'Content-Type': 'application/json' },
        timeout: 8000,
        validateStatus: () => true,
      });
      return res;
    };

    try {
      let res = await attempt();
      // Automatic 1x retry on transient 5xx responses
      if (res.status >= 500) {
        await new Promise((r) => setTimeout(r, 400));
        res = await attempt();
      }

      const data = res.data || {};
      const ok = res.status >= 200 && res.status < 300 && !data.error;
      const errMsg = data?.error
        ? `${data.error.type || 'MetaError'} (${data.error.code || res.status}): ${data.error.message || 'Unknown Meta Graph API error'}`
        : ok
          ? undefined
          : `HTTP ${res.status} from Meta Graph API`;

      return {
        ok,
        httpStatus: res.status,
        eventsReceived: typeof data.events_received === 'number' ? data.events_received : undefined,
        fbTraceId: data.fbtrace_id || data?.error?.fbtrace_id || undefined,
        responseBody: data,
        errorMessage: errMsg,
      };
    } catch (err: any) {
      // Retry once on transient network timeout/socket error
      try {
        await new Promise((r) => setTimeout(r, 400));
        const res = await attempt();
        const data = res.data || {};
        const ok = res.status >= 200 && res.status < 300 && !data.error;
        return {
          ok,
          httpStatus: res.status,
          eventsReceived: typeof data.events_received === 'number' ? data.events_received : undefined,
          fbTraceId: data.fbtrace_id || data?.error?.fbtrace_id || undefined,
          responseBody: data,
          errorMessage: ok ? undefined : data?.error?.message || `HTTP ${res.status}`,
        };
      } catch (retryErr: any) {
        return {
          ok: false,
          httpStatus: 0,
          responseBody: null,
          errorMessage: retryErr?.message || err?.message || 'Network error reaching graph.facebook.com',
        };
      }
    }
  }

  /**
   * Core CAPI event dispatcher — hashes PII, logs delivery telemetry, and posts to Meta Graph API.
   */
  async dispatchEvent(input: DispatchCapiEventInput) {
    const [pixelId, accessToken, configuredTestCode, apiVersion, defaultWebsite] = await Promise.all([
      this.settingsService.getEffectiveValue('META_PIXEL_ID'),
      this.settingsService.getEffectiveValue('META_CAPI_ACCESS_TOKEN'),
      this.settingsService.getEffectiveValue('META_CAPI_TEST_EVENT_CODE'),
      this.settingsService.getEffectiveValue('META_CAPI_API_VERSION', 'v21.0'),
      this.settingsService.getEffectiveValue('COMPANY_WEBSITE', 'https://internship.emperorsmartsolutions.com'),
    ]);

    const eventId = input.eventId || `evt_${crypto.randomUUID()}`;
    const eventTime = Math.floor(Date.now() / 1000);
    const eventSourceUrl = input.eventSourceUrl || defaultWebsite;
    const testEventCode = (input.overrideTestEventCode ?? configuredTestCode).trim() || undefined;
    const isTestEvent = Boolean(input.forceTestEvent || testEventCode);

    const { userData, matchedFields } = this.buildUserData(input.userData);

    const eventPayload: Record<string, unknown> = {
      event_name: input.eventName,
      event_time: eventTime,
      event_id: eventId,
      action_source: input.actionSource || 'website',
      event_source_url: eventSourceUrl,
      user_data: userData,
    };

    if (input.customData && Object.keys(input.customData).length > 0) {
      eventPayload.custom_data = input.customData;
    }

    const requestBody: Record<string, unknown> = {
      data: [eventPayload],
    };
    if (testEventCode) {
      requestBody.test_event_code = testEventCode;
    }

    // If Pixel ID or CAPI Access Token is not yet configured, log as SKIPPED so Admin can see funnel activity
    if (!pixelId || !accessToken) {
      const missingParts = [
        !pixelId ? 'META_PIXEL_ID' : null,
        !accessToken ? 'META_CAPI_ACCESS_TOKEN' : null,
      ]
        .filter(Boolean)
        .join(' & ');

      return this.prisma.metaConversionEventLog.create({
        data: {
          eventName: input.eventName,
          eventId,
          source: input.source,
          applicationId: input.applicationId || null,
          pixelId: pixelId || null,
          eventSourceUrl,
          isTestEvent,
          testEventCode: testEventCode || null,
          matchedFieldsJson: JSON.stringify(matchedFields),
          customDataJson: input.customData ? JSON.stringify(input.customData) : null,
          requestPayloadJson: JSON.stringify(requestBody),
          deliveryStatus: MetaCapiDeliveryStatus.SKIPPED as any,
          errorMessage: `Skipped: ${missingParts} not configured in Admin Settings.`,
          firedAt: new Date(),
        },
      });
    }

    const result = await this.postToMetaGraph(pixelId, accessToken, apiVersion, requestBody);

    const log = await this.prisma.metaConversionEventLog.create({
      data: {
        eventName: input.eventName,
        eventId,
        source: input.source,
        applicationId: input.applicationId || null,
        pixelId,
        eventSourceUrl,
        isTestEvent,
        testEventCode: testEventCode || null,
        matchedFieldsJson: JSON.stringify(matchedFields),
        customDataJson: input.customData ? JSON.stringify(input.customData) : null,
        requestPayloadJson: JSON.stringify(requestBody),
        deliveryStatus: (result.ok ? MetaCapiDeliveryStatus.SENT : MetaCapiDeliveryStatus.FAILED) as any,
        httpStatus: result.httpStatus || null,
        eventsReceived: result.eventsReceived ?? null,
        fbTraceId: result.fbTraceId || null,
        responseJson: result.responseBody ? JSON.stringify(result.responseBody) : null,
        errorMessage: result.errorMessage || null,
        firedAt: new Date(),
      },
    });

    if (!result.ok) {
      this.logger.warn(
        `Meta CAPI ${input.eventName} (${eventId}) failed: ${result.errorMessage || 'Unknown error'}`,
      );
    }

    return log;
  }

  /**
   * Public web funnel relay (PageView, ViewContent, StartApplication)
   */
  async fireWebRelayEvent(
    dto: {
      eventName: string;
      eventId?: string;
      sourceUrl?: string;
      fbp?: string;
      fbc?: string;
      fbclid?: string;
      phone?: string;
      customData?: Record<string, unknown>;
    },
    reqMeta: { ip?: string; ua?: string; fbpCookie?: string; fbcCookie?: string },
  ) {
    if (!ALLOWED_WEB_RELAY_EVENTS.has(dto.eventName)) {
      return { ignored: true, reason: 'Unsupported web relay event name' };
    }

    const log = await this.dispatchEvent({
      eventName: dto.eventName,
      eventId: dto.eventId,
      source: 'WEB_RELAY',
      actionSource: 'website',
      eventSourceUrl: dto.sourceUrl,
      userData: {
        phone: dto.phone,
        clientIp: reqMeta.ip,
        clientUserAgent: reqMeta.ua,
        fbp: dto.fbp || reqMeta.fbpCookie,
        fbc: dto.fbc || reqMeta.fbcCookie,
        fbclid: dto.fbclid,
        city: 'ahmedabad',
        state: 'gujarat',
        country: 'in',
      },
      customData: dto.customData,
    });

    return {
      id: log.id,
      eventName: log.eventName,
      eventId: log.eventId,
      deliveryStatus: log.deliveryStatus,
    };
  }

  /**
   * Fires high-EMQ Lead CAPI event on candidate application submission
   */
  async fireApplicationLead(
    application: {
      id: string;
      applicationCode: string;
      fbp?: string | null;
      fbc?: string | null;
      fbclid?: string | null;
      landingUrl?: string | null;
      clientIp?: string | null;
      clientUserAgent?: string | null;
      utmSource?: string | null;
      utmCampaign?: string | null;
    },
    candidate: {
      id: string;
      fullName: string;
      email: string;
      whatsappNumber: string;
      mobileNumber: string;
      dateOfBirth: Date;
      gender: string;
    },
    opts?: { eventId?: string; sourceUrl?: string },
  ) {
    const programValueStr = await this.settingsService.getEffectiveValue('META_PROGRAM_VALUE_INR', '30000');
    const programValue = Number(programValueStr) || 30000;

    return this.dispatchEvent({
      eventName: 'Lead',
      eventId: opts?.eventId || `lead_${application.applicationCode}`,
      source: 'APPLICATION_SUBMIT',
      actionSource: 'website',
      eventSourceUrl: opts?.sourceUrl || application.landingUrl || undefined,
      applicationId: application.id,
      userData: {
        email: candidate.email,
        phone: candidate.whatsappNumber || candidate.mobileNumber,
        fullName: candidate.fullName,
        dateOfBirth: candidate.dateOfBirth,
        gender: candidate.gender,
        city: 'ahmedabad',
        state: 'gujarat',
        country: 'in',
        externalId: candidate.id,
        clientIp: application.clientIp,
        clientUserAgent: application.clientUserAgent,
        fbp: application.fbp,
        fbc: application.fbc,
        fbclid: application.fbclid,
      },
      customData: {
        content_name: 'Full-Stack, Mobile & AI Engineering Internship',
        content_category: 'Internship Program',
        predicted_ltv: programValue,
        currency: 'INR',
        application_code: application.applicationCode,
        ...(application.utmCampaign ? { utm_campaign: application.utmCampaign } : {}),
        ...(application.utmSource ? { utm_source: application.utmSource } : {}),
      },
    });
  }

  /**
   * Auto-fires CRM offline conversion feedback when HR advances candidate status
   */
  async fireCrmStatusEvent(applicationId: string, newStatus: ApplicationStatus) {
    const statusMap: Partial<Record<ApplicationStatus, { eventName: string; includePurchaseValue: boolean }>> = {
      [ApplicationStatus.SHORTLISTED]: { eventName: 'QualifiedLead', includePurchaseValue: false },
      [ApplicationStatus.INTERVIEW_SCHEDULED]: { eventName: 'Schedule', includePurchaseValue: false },
      [ApplicationStatus.SELECTED]: { eventName: 'Purchase', includePurchaseValue: true },
    };

    const mapping = statusMap[newStatus];
    if (!mapping) return null;

    // Deterministic eventId guarantees no duplicate Meta conversions if HR re-saves the same status
    const deterministicEventId = `crm_${applicationId}_${newStatus}`;
    const alreadySent = await this.prisma.metaConversionEventLog.findFirst({
      where: {
        eventId: deterministicEventId,
        deliveryStatus: MetaCapiDeliveryStatus.SENT as any,
      },
    });
    if (alreadySent) {
      return alreadySent;
    }

    const app = await this.prisma.jobApplication.findUnique({
      where: { id: applicationId },
      include: { candidate: true },
    });
    if (!app || !app.candidate) return null;

    const programValueStr = await this.settingsService.getEffectiveValue('META_PROGRAM_VALUE_INR', '30000');
    const programValue = Number(programValueStr) || 30000;

    const customData: Record<string, unknown> = {
      content_name: 'Full-Stack, Mobile & AI Engineering Internship',
      content_category: 'Internship Enrollment',
      application_code: app.applicationCode,
      crm_status: newStatus,
    };

    if (mapping.includePurchaseValue) {
      customData.value = programValue;
      customData.currency = 'INR';
    }

    return this.dispatchEvent({
      eventName: mapping.eventName,
      eventId: deterministicEventId,
      source: 'CRM_STATUS',
      actionSource: 'system_generated',
      eventSourceUrl: app.landingUrl || undefined,
      applicationId: app.id,
      userData: {
        email: app.candidate.email,
        phone: app.candidate.whatsappNumber || app.candidate.mobileNumber,
        fullName: app.candidate.fullName,
        dateOfBirth: app.candidate.dateOfBirth,
        gender: app.candidate.gender,
        city: 'ahmedabad',
        state: 'gujarat',
        country: 'in',
        externalId: app.candidate.id,
        clientIp: app.clientIp,
        clientUserAgent: app.clientUserAgent,
        fbp: app.fbp,
        fbc: app.fbc,
        fbclid: app.fbclid,
      },
      customData,
    });
  }

  /**
   * Admin 1-click live Test Signal to immediately verify Meta CAPI connectivity
   */
  async sendTestSignal(opts: {
    eventName?: string;
    testEventCode?: string;
    clientIp?: string;
    clientUserAgent?: string;
  }) {
    const eventName = opts.eventName?.trim() || 'Lead';
    const programValueStr = await this.settingsService.getEffectiveValue('META_PROGRAM_VALUE_INR', '30000');
    const programValue = Number(programValueStr) || 30000;

    const log = await this.dispatchEvent({
      eventName,
      eventId: `test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      source: 'ADMIN_TEST',
      actionSource: 'website',
      overrideTestEventCode: opts.testEventCode,
      forceTestEvent: true,
      userData: {
        email: 'test-signal@emperorsmartsolutions.com',
        phone: '9876543210',
        fullName: 'Emperor Test Candidate',
        city: 'ahmedabad',
        state: 'gujarat',
        country: 'in',
        externalId: 'ess_admin_test_signal',
        clientIp: opts.clientIp,
        clientUserAgent: opts.clientUserAgent,
      },
      customData: {
        content_name: 'Meta CAPI Live Verification Signal',
        currency: 'INR',
        value: eventName === 'Purchase' ? programValue : 0,
      },
    });

    return {
      success: log.deliveryStatus === MetaCapiDeliveryStatus.SENT,
      log,
    };
  }

  /**
   * Manual retry for any FAILED or SKIPPED CAPI signal log
   */
  async retrySignal(logId: string) {
    const existing = await this.prisma.metaConversionEventLog.findUnique({
      where: { id: logId },
    });
    if (!existing) {
      throw new NotFoundException('Meta CAPI signal log not found');
    }

    const [pixelId, accessToken, configuredTestCode, apiVersion] = await Promise.all([
      this.settingsService.getEffectiveValue('META_PIXEL_ID'),
      this.settingsService.getEffectiveValue('META_CAPI_ACCESS_TOKEN'),
      this.settingsService.getEffectiveValue('META_CAPI_TEST_EVENT_CODE'),
      this.settingsService.getEffectiveValue('META_CAPI_API_VERSION', 'v21.0'),
    ]);

    if (!pixelId || !accessToken) {
      return this.prisma.metaConversionEventLog.update({
        where: { id: logId },
        data: {
          deliveryStatus: MetaCapiDeliveryStatus.SKIPPED as any,
          errorMessage: 'Cannot retry: META_PIXEL_ID or META_CAPI_ACCESS_TOKEN is missing in Admin Settings.',
          retryCount: { increment: 1 },
        },
      });
    }

    let payload: Record<string, unknown>;
    try {
      payload = existing.requestPayloadJson ? JSON.parse(existing.requestPayloadJson) : { data: [] };
    } catch {
      payload = { data: [] };
    }

    // Refresh event_time on retry so Meta accepts events cleanly within its 7-day window
    if (Array.isArray(payload.data) && payload.data[0] && typeof payload.data[0] === 'object') {
      (payload.data[0] as Record<string, unknown>).event_time = Math.floor(Date.now() / 1000);
    }
    if (configuredTestCode) {
      payload.test_event_code = configuredTestCode;
    } else {
      delete payload.test_event_code;
    }

    const result = await this.postToMetaGraph(pixelId, accessToken, apiVersion, payload);

    return this.prisma.metaConversionEventLog.update({
      where: { id: logId },
      data: {
        pixelId,
        testEventCode: configuredTestCode || null,
        isTestEvent: Boolean(configuredTestCode),
        requestPayloadJson: JSON.stringify(payload),
        deliveryStatus: (result.ok ? MetaCapiDeliveryStatus.SENT : MetaCapiDeliveryStatus.FAILED) as any,
        httpStatus: result.httpStatus || null,
        eventsReceived: result.eventsReceived ?? null,
        fbTraceId: result.fbTraceId || null,
        responseJson: result.responseBody ? JSON.stringify(result.responseBody) : null,
        errorMessage: result.errorMessage || null,
        retryCount: { increment: 1 },
        firedAt: new Date(),
      },
    });
  }

  /**
   * Paginated signal log list for Admin /meta-signals console
   */
  async getSignalLogs(params: {
    page?: number;
    limit?: number;
    eventName?: string;
    deliveryStatus?: string;
    source?: string;
  }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 25));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.eventName) where.eventName = params.eventName;
    if (params.deliveryStatus) where.deliveryStatus = params.deliveryStatus;
    if (params.source) where.source = params.source;

    const [total, rows] = await Promise.all([
      this.prisma.metaConversionEventLog.count({ where }),
      this.prisma.metaConversionEventLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          application: {
            select: {
              id: true,
              applicationCode: true,
              utmSource: true,
              utmCampaign: true,
              candidate: { select: { fullName: true } },
            },
          },
        },
      }),
    ]);

    return {
      data: rows.map((r) => ({
        ...r,
        matchedFields: r.matchedFieldsJson ? JSON.parse(r.matchedFieldsJson) : {},
        customData: r.customDataJson ? JSON.parse(r.customDataJson) : null,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Live CAPI health summary & configuration checklist for Admin dashboard
   */
  async getHealthSummary() {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [
      publicCfg,
      totalCount,
      sentCount,
      failedCount,
      skippedCount,
      last24hSent,
      last24hFailed,
      latestSignal,
      recentSentWithFields,
      byEventRaw,
    ] = await Promise.all([
      this.settingsService.getPublicMarketingConfig(),
      this.prisma.metaConversionEventLog.count(),
      this.prisma.metaConversionEventLog.count({ where: { deliveryStatus: 'SENT' } }),
      this.prisma.metaConversionEventLog.count({ where: { deliveryStatus: 'FAILED' } }),
      this.prisma.metaConversionEventLog.count({ where: { deliveryStatus: 'SKIPPED' } }),
      this.prisma.metaConversionEventLog.count({
        where: { deliveryStatus: 'SENT', createdAt: { gte: since24h } },
      }),
      this.prisma.metaConversionEventLog.count({
        where: { deliveryStatus: 'FAILED', createdAt: { gte: since24h } },
      }),
      this.prisma.metaConversionEventLog.findFirst({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          eventName: true,
          deliveryStatus: true,
          fbTraceId: true,
          firedAt: true,
          createdAt: true,
          errorMessage: true,
        },
      }),
      this.prisma.metaConversionEventLog.findMany({
        where: { eventName: { in: ['Lead', 'QualifiedLead', 'Schedule', 'Purchase'] } },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: { matchedFieldsJson: true },
      }),
      this.prisma.metaConversionEventLog.groupBy({
        by: ['eventName', 'deliveryStatus'],
        _count: { id: true },
      }),
    ]);

    const attempted = sentCount + failedCount;
    const successRatePercent = attempted > 0 ? Math.round((sentCount / attempted) * 1000) / 10 : null;

    // Average count of EMQ match parameters on Lead/CRM events
    let avgMatchParams = 0;
    if (recentSentWithFields.length > 0) {
      const sum = recentSentWithFields.reduce((acc, row) => {
        if (!row.matchedFieldsJson) return acc;
        try {
          const obj = JSON.parse(row.matchedFieldsJson) as Record<string, boolean>;
          return acc + Object.values(obj).filter(Boolean).length;
        } catch {
          return acc;
        }
      }, 0);
      avgMatchParams = Math.round((sum / recentSentWithFields.length) * 10) / 10;
    }

    const eventBreakdown: Record<string, { sent: number; failed: number; skipped: number }> = {};
    for (const row of byEventRaw) {
      if (!eventBreakdown[row.eventName]) {
        eventBreakdown[row.eventName] = { sent: 0, failed: 0, skipped: 0 };
      }
      if (row.deliveryStatus === 'SENT') eventBreakdown[row.eventName].sent += row._count.id;
      else if (row.deliveryStatus === 'FAILED') eventBreakdown[row.eventName].failed += row._count.id;
      else if (row.deliveryStatus === 'SKIPPED') eventBreakdown[row.eventName].skipped += row._count.id;
    }

    return {
      checklist: {
        pixelConfigured: Boolean(publicCfg.metaPixelId),
        capiTokenConfigured: publicCfg.capiConfigured,
        domainVerified: Boolean(publicCfg.metaDomainVerification),
        testModeActive: publicCfg.testModeActive,
        ga4Configured: Boolean(publicCfg.ga4MeasurementId),
        clarityConfigured: Boolean(publicCfg.clarityProjectId),
        skipBreakGlassForAds: publicCfg.metaSkipBreakGlassForAds,
      },
      metrics: {
        totalCount,
        sentCount,
        failedCount,
        skippedCount,
        last24hSent,
        last24hFailed,
        successRatePercent,
        avgMatchParams,
      },
      latestSignal,
      eventBreakdown,
    };
  }
}
