"use client";

import React, { useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import type { PublicMarketingConfig } from "@/lib/marketing-server";
import { captureAttributionFromUrl, trackMetaFunnelEvent } from "@/lib/marketing";

const PRIVATE_ADMIN_PREFIXES = [
  "/dashboard",
  "/applications",
  "/partial-leads",
  "/candidates",
  "/interviews",
  "/feedback",
  "/whatsapp-logs",
  "/email-logs",
  "/meta-signals",
  "/reports",
  "/users",
  "/roles",
  "/audit-logs",
  "/settings",
  "/jobs-manager",
  "/login",
];

function isPrivateAdminRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return PRIVATE_ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

interface TrackingScriptsProps {
  config: PublicMarketingConfig;
}

export function TrackingScripts({ config }: TrackingScriptsProps) {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);
  const isAdmin = isPrivateAdminRoute(pathname);

  // Capture UTMs & fbclid immediately on any public landing page + fire deduplicated PageView
  useEffect(() => {
    if (isAdmin) return;
    captureAttributionFromUrl();

    const currentKey = `${pathname || "/"}`;
    if (lastTrackedPathRef.current === currentKey) return;
    lastTrackedPathRef.current = currentKey;

    // Give Pixel stub / fbevents a tiny tick to initialize on first mount before firing PageView
    const timer = window.setTimeout(() => {
      trackMetaFunnelEvent("PageView", {
        customData: { page_path: currentKey },
      });
    }, 120);

    return () => window.clearTimeout(timer);
  }, [pathname, isAdmin]);

  if (isAdmin) {
    return null;
  }

  const pixelId = config.metaPixelId?.trim();
  const ga4Id = config.ga4MeasurementId?.trim();
  const clarityId = config.clarityProjectId?.trim();

  return (
    <>
      {/* META PIXEL (BROWSER SIDE — DEDUPLICATED WITH NESTJS CAPI VIA SHARED event_id) */}
      {pixelId && (
        <Script
          id="meta-pixel-base"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', ${JSON.stringify(pixelId)});
            `,
          }}
        />
      )}

      {/* GOOGLE ANALYTICS 4 (OPTIONAL — CONFIGURED IN ADMIN SETTINGS) */}
      {ga4Id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`}
            strategy="afterInteractive"
          />
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                gtag('js', new Date());
                gtag('config', ${JSON.stringify(ga4Id)}, { send_page_view: true });
              `,
            }}
          />
        </>
      )}

      {/* MICROSOFT CLARITY HEATMAPS & SESSION RECORDINGS (OPTIONAL — CONFIGURED IN ADMIN SETTINGS) */}
      {clarityId && (
        <Script
          id="ms-clarity-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", ${JSON.stringify(clarityId)});
            `,
          }}
        />
      )}
    </>
  );
}
