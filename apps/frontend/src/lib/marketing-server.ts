import { cache } from "react";

export interface PublicMarketingConfig {
  metaPixelId: string;
  metaDomainVerification: string;
  metaSkipBreakGlassForAds: boolean;
  metaProgramValueInr: number;
  ga4MeasurementId: string;
  clarityProjectId: string;
  googleSiteVerification: string;
  companyWebsite: string;
  capiConfigured: boolean;
  testModeActive: boolean;
}

const DEFAULT_WEBSITE =
  process.env.NEXT_PUBLIC_SITE_URL || "https://internship.emperorsmartsolutions.com";

export function getEnvFallbackMarketingConfig(): PublicMarketingConfig {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || process.env.META_PIXEL_ID || "";
  return {
    metaPixelId: pixelId,
    metaDomainVerification:
      process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION || process.env.META_DOMAIN_VERIFICATION || "",
    metaSkipBreakGlassForAds:
      (process.env.META_SKIP_BREAK_GLASS_FOR_ADS || "false").toLowerCase() === "true",
    metaProgramValueInr: Number(process.env.META_PROGRAM_VALUE_INR || 30000) || 30000,
    ga4MeasurementId: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || process.env.GA4_MEASUREMENT_ID || "",
    clarityProjectId: process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || process.env.CLARITY_PROJECT_ID || "",
    googleSiteVerification:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.GOOGLE_SITE_VERIFICATION || "",
    companyWebsite: DEFAULT_WEBSITE,
    capiConfigured: Boolean(pixelId && process.env.META_CAPI_ACCESS_TOKEN),
    testModeActive: Boolean(process.env.META_CAPI_TEST_EVENT_CODE),
  };
}

const CONFIG_CACHE_TTL_MS = 30_000;
let cachedServerConfig: { data: PublicMarketingConfig; expiresAt: number } | null = null;
let inFlightConfigPromise: Promise<PublicMarketingConfig> | null = null;

async function fetchPublicMarketingConfigOnce(): Promise<PublicMarketingConfig> {
  const now = Date.now();
  if (cachedServerConfig && cachedServerConfig.expiresAt > now) {
    return cachedServerConfig.data;
  }

  if (inFlightConfigPromise) {
    return inFlightConfigPromise;
  }

  const fallback = getEnvFallbackMarketingConfig();
  const publicApiUrl = process.env.NEXT_PUBLIC_API_URL || "";
  const apiOriginFromPublic = publicApiUrl.startsWith("http")
    ? publicApiUrl.replace(/\/api\/v1\/?$/, "")
    : "";
  const backendOrigin =
    process.env.BACKEND_ORIGIN ||
    apiOriginFromPublic ||
    "http://127.0.0.1:4000";

  inFlightConfigPromise = (async () => {
    try {
      const res = await fetch(`${backendOrigin}/api/v1/marketing/config`, {
        cache: "no-store",
        signal: AbortSignal.timeout(800),
      });

      if (!res.ok) return fallback;
      const data = await res.json();
      const merged: PublicMarketingConfig = {
        ...fallback,
        ...data,
        companyWebsite: data?.companyWebsite || fallback.companyWebsite,
      };
      cachedServerConfig = {
        data: merged,
        expiresAt: Date.now() + CONFIG_CACHE_TTL_MS,
      };
      return merged;
    } catch {
      return cachedServerConfig?.data || fallback;
    } finally {
      inFlightConfigPromise = null;
    }
  })();

  return inFlightConfigPromise;
}

// Per-request React cache() + 30s in-memory TTL prevents 3x redundant SSR calls per page load
export const getPublicMarketingConfigServer = cache(fetchPublicMarketingConfigOnce);
