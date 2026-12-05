import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditActionType } from '@recruitment/shared';

const SECRET_KEYS = new Set<string>(['META_CAPI_ACCESS_TOKEN']);

const SETTING_DEFAULTS: Record<string, { description: string; defaultValue?: string }> = {
  META_PIXEL_ID: {
    description: 'Meta Pixel / Dataset ID for Browser Pixel and Conversions API',
  },
  META_CAPI_ACCESS_TOKEN: {
    description: 'Meta Conversions API (CAPI) System User Access Token (masked in UI)',
  },
  META_CAPI_TEST_EVENT_CODE: {
    description: 'Optional Meta Events Manager Test Event Code (e.g. TEST12345). Clear before live ads.',
  },
  META_CAPI_API_VERSION: {
    description: 'Meta Graph API version for Conversions API calls',
    defaultValue: 'v21.0',
  },
  META_DOMAIN_VERIFICATION: {
    description: 'Meta Business Manager facebook-domain-verification meta tag content value',
  },
  META_SKIP_BREAK_GLASS_FOR_ADS: {
    description: 'When true, visitors from Meta Ads (?fbclid or utm_source=meta/fb/ig) bypass Break-Glass',
    defaultValue: 'false',
  },
  META_PROGRAM_VALUE_INR: {
    description: 'Program fee value in INR sent on CRM Purchase CAPI event when candidate is SELECTED',
    defaultValue: '30000',
  },
  GA4_MEASUREMENT_ID: {
    description: 'Optional Google Analytics 4 Measurement ID (e.g. G-XXXXXXXXXX)',
  },
  CLARITY_PROJECT_ID: {
    description: 'Optional Microsoft Clarity Project ID for heatmaps and session recordings',
  },
  GOOGLE_SITE_VERIFICATION: {
    description: 'Optional Google Search Console HTML verification meta tag content value',
  },
};

function maskSecret(val: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (trimmed.length <= 6) return '••••••••';
  return `••••••••••••${trimmed.slice(-4)}`;
}

@Injectable()
export class SettingsService {
  private cache = new Map<string, { value: string; expiresAt: number }>();
  private readonly cacheTtlMs = 30_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  isSecretKey(key: string): boolean {
    return SECRET_KEYS.has(key);
  }

  async getAll() {
    const rows = await this.prisma.systemSetting.findMany({
      orderBy: { key: 'asc' },
    });

    return rows.map((row) => {
      const isSecret = this.isSecretKey(row.key);
      const hasEnvFallback = Boolean(process.env[row.key]?.trim());
      const hasDbValue = Boolean(row.value?.trim());
      return {
        ...row,
        isSecret,
        isConfigured: hasDbValue || hasEnvFallback,
        value: isSecret ? maskSecret(row.value) : row.value,
      };
    });
  }

  async getEffectiveValue(key: string, fallback = ''): Promise<string> {
    const now = Date.now();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    const row = await this.prisma.systemSetting.findUnique({
      where: { key },
      select: { value: true },
    });

    const dbVal = row?.value?.trim() || '';
    const envVal = process.env[key]?.trim() || '';
    const effective = dbVal || envVal || SETTING_DEFAULTS[key]?.defaultValue || fallback;

    this.cache.set(key, { value: effective, expiresAt: now + this.cacheTtlMs });
    return effective;
  }

  async getPublicMarketingConfig() {
    const [
      metaPixelId,
      metaCapiToken,
      metaTestEventCode,
      metaDomainVerification,
      metaSkipBreakGlassForAds,
      metaProgramValueInr,
      ga4MeasurementId,
      clarityProjectId,
      googleSiteVerification,
      companyWebsite,
    ] = await Promise.all([
      this.getEffectiveValue('META_PIXEL_ID'),
      this.getEffectiveValue('META_CAPI_ACCESS_TOKEN'),
      this.getEffectiveValue('META_CAPI_TEST_EVENT_CODE'),
      this.getEffectiveValue('META_DOMAIN_VERIFICATION'),
      this.getEffectiveValue('META_SKIP_BREAK_GLASS_FOR_ADS', 'false'),
      this.getEffectiveValue('META_PROGRAM_VALUE_INR', '30000'),
      this.getEffectiveValue('GA4_MEASUREMENT_ID'),
      this.getEffectiveValue('CLARITY_PROJECT_ID'),
      this.getEffectiveValue('GOOGLE_SITE_VERIFICATION'),
      this.getEffectiveValue('COMPANY_WEBSITE', 'https://internship.emperorsmartsolutions.com'),
    ]);

    return {
      metaPixelId,
      metaDomainVerification,
      metaSkipBreakGlassForAds: metaSkipBreakGlassForAds.toLowerCase() === 'true',
      metaProgramValueInr: Number(metaProgramValueInr) || 30000,
      ga4MeasurementId,
      clarityProjectId,
      googleSiteVerification,
      companyWebsite,
      capiConfigured: Boolean(metaPixelId && metaCapiToken),
      testModeActive: Boolean(metaTestEventCode),
    };
  }

  async update(key: string, rawValue: string, updatedById: string) {
    const value = typeof rawValue === 'string' ? rawValue.trim() : '';
    const isSecret = this.isSecretKey(key);

    const existing = await this.prisma.systemSetting.findUnique({
      where: { key },
    });

    // If user leaves a masked placeholder untouched in Admin UI, keep existing secret intact
    if (isSecret && value.startsWith('••••')) {
      return {
        ...(existing || { key, value: '', description: SETTING_DEFAULTS[key]?.description || null }),
        isSecret: true,
        isConfigured: Boolean(existing?.value?.trim() || process.env[key]?.trim()),
        value: existing ? maskSecret(existing.value) : '',
      };
    }

    const updated = await this.prisma.systemSetting.upsert({
      where: { key },
      update: {
        value,
        updatedById,
      },
      create: {
        key,
        value,
        description: SETTING_DEFAULTS[key]?.description || 'System configuration variable',
        updatedById,
      },
    });

    this.cache.delete(key);

    await this.auditService.log({
      actorId: updatedById,
      action: AuditActionType.SETTINGS_UPDATED,
      entityType: 'SystemSetting',
      entityId: key,
      beforeSnapshot: { value: isSecret ? '[REDACTED]' : existing?.value || '' },
      afterSnapshot: { value: isSecret ? (value ? '[REDACTED_UPDATED]' : '[CLEARED]') : value },
    });

    return {
      ...updated,
      isSecret,
      isConfigured: Boolean(updated.value?.trim() || process.env[key]?.trim()),
      value: isSecret ? maskSecret(updated.value) : updated.value,
    };
  }
}
