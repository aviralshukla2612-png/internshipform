"use client";

export interface StoredAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  fbclid?: string;
  fbp?: string;
  fbc?: string;
  landingUrl?: string;
  sourceUrl?: string;
}

const STORAGE_KEY = "ess_marketing_attribution_v1";
const COOKIE_KEY = "ess_attr";

const STANDARD_META_EVENTS = new Set([
  "PageView",
  "ViewContent",
  "Lead",
  "CompleteRegistration",
  "Schedule",
  "Purchase",
  "InitiateCheckout",
]);

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: any;
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
    clarity?: (...args: any[]) => void;
  }
}

export function getCookieValue(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function setCookieValue(name: string, value: string, maxAgeDays = 30) {
  if (typeof document === "undefined") return;
  const maxAge = maxAgeDays * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function generateMetaEventId(prefix = "evt"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Captures UTM parameters, fbclid, and synthesizes _fbc cookie when landing from a Meta Ad.
 */
export function captureAttributionFromUrl(): StoredAttribution {
  if (typeof window === "undefined") return {};

  const existing = getStoredAttribution();
  const params = new URLSearchParams(window.location.search);

  const utmSource = params.get("utm_source") || existing.utmSource;
  const utmMedium = params.get("utm_medium") || existing.utmMedium;
  const utmCampaign = params.get("utm_campaign") || existing.utmCampaign;
  const utmContent = params.get("utm_content") || existing.utmContent;
  const utmTerm = params.get("utm_term") || existing.utmTerm;
  const fbclid = params.get("fbclid") || existing.fbclid;

  // Ensure _fbc cookie exists when arriving with ?fbclid=... (critical for Meta CAPI EMQ)
  let fbc = getCookieValue("_fbc") || existing.fbc;
  if (params.get("fbclid")) {
    fbc = `fb.1.${Date.now()}.${params.get("fbclid")}`;
    setCookieValue("_fbc", fbc, 90);
  }

  const fbp = getCookieValue("_fbp") || existing.fbp;
  const landingUrl = existing.landingUrl || window.location.href;

  const updated: StoredAttribution = {
    ...(utmSource ? { utmSource } : {}),
    ...(utmMedium ? { utmMedium } : {}),
    ...(utmCampaign ? { utmCampaign } : {}),
    ...(utmContent ? { utmContent } : {}),
    ...(utmTerm ? { utmTerm } : {}),
    ...(fbclid ? { fbclid } : {}),
    ...(fbp ? { fbp } : {}),
    ...(fbc ? { fbc } : {}),
    landingUrl,
    sourceUrl: window.location.href,
  };

  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setCookieValue(
      COOKIE_KEY,
      JSON.stringify({
        utmSource: updated.utmSource,
        utmMedium: updated.utmMedium,
        utmCampaign: updated.utmCampaign,
        utmContent: updated.utmContent,
        utmTerm: updated.utmTerm,
        fbclid: updated.fbclid,
        landingUrl: updated.landingUrl,
      }),
      30,
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return updated;
}

export function getStoredAttribution(): StoredAttribution {
  if (typeof window === "undefined") return {};

  let parsed: StoredAttribution = {};
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY) || getCookieValue(COOKIE_KEY);
    if (raw) parsed = JSON.parse(raw);
  } catch {
    parsed = {};
  }

  const liveFbp = getCookieValue("_fbp");
  const liveFbc = getCookieValue("_fbc");

  return {
    ...parsed,
    ...(liveFbp ? { fbp: liveFbp } : {}),
    ...(liveFbc ? { fbc: liveFbc } : {}),
    sourceUrl: window.location.href,
  };
}

/**
 * Determines whether the Break-Glass intro should be bypassed for A/B testing or Meta Ad traffic.
 */
export function shouldBypassBreakGlass(skipForAdsSetting: boolean): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);

  // Explicit URL override (?direct=1 or ?skip_glass=1) works anytime for Meta Ad A/B tests
  if (params.get("direct") === "1" || params.get("skip_glass") === "1") {
    return true;
  }

  if (!skipForAdsSetting) return false;

  const fbclid = params.get("fbclid");
  const utmSource = (params.get("utm_source") || "").toLowerCase();
  const isMetaAdTraffic =
    Boolean(fbclid) ||
    ["meta", "fb", "facebook", "ig", "instagram", "meta_ads", "fb_ads", "ig_ads"].includes(
      utmSource,
    );

  return isMetaAdTraffic;
}

/**
 * Dual-channel Meta Pixel + Server CAPI + GA4 event tracker with exact event_id deduplication.
 */
export function trackMetaFunnelEvent(
  eventName: string,
  options?: {
    eventId?: string;
    customData?: Record<string, unknown>;
    phone?: string;
    skipServerRelay?: boolean;
  },
): string {
  const eventId = options?.eventId || generateMetaEventId(eventName.toLowerCase());
  if (typeof window === "undefined") return eventId;

  const attr = getStoredAttribution();
  const customData = options?.customData || {};

  // 1. Browser Meta Pixel (deduplicated with Server CAPI via identical eventID)
  try {
    if (typeof window.fbq === "function") {
      const fbMethod = STANDARD_META_EVENTS.has(eventName) ? "track" : "trackCustom";
      window.fbq(fbMethod, eventName, customData, { eventID: eventId });
    }
  } catch {
    // Non-fatal
  }

  // 2. Mirror to Google Analytics 4 when active
  try {
    if (typeof window.gtag === "function" && eventName !== "PageView") {
      const gaMap: Record<string, string> = {
        ViewContent: "view_item",
        StartApplication: "begin_checkout",
        Lead: "generate_lead",
      };
      window.gtag("event", gaMap[eventName] || eventName.toLowerCase(), {
        ...customData,
        event_id: eventId,
      });
    }
  } catch {
    // Non-fatal
  }

  // 3. Server-side Meta CAPI Relay (skipped for Lead since POST /applications/submit fires Lead with full PII)
  if (!options?.skipServerRelay) {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    const relayUrl = `${apiBase.replace(/\/$/, "")}/marketing/events`;

    try {
      void fetch(relayUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        keepalive: true,
        body: JSON.stringify({
          eventName,
          eventId,
          sourceUrl: window.location.href,
          fbp: attr.fbp,
          fbc: attr.fbc,
          fbclid: attr.fbclid,
          phone: options?.phone,
          customData,
        }),
      }).catch(() => {});
    } catch {
      // Non-fatal
    }
  }

  return eventId;
}
