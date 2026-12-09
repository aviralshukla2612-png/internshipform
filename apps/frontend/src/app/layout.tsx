import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { TrackingScripts } from "@/components/marketing/tracking-scripts";
import { getPublicMarketingConfigServer } from "@/lib/marketing-server";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#000000",
};

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicMarketingConfigServer();
  const siteUrl = (
    config.companyWebsite || "https://internship.emperorsmartsolutions.com"
  ).replace(/\/$/, "");

  const otherMeta: Record<string, string> = {};
  if (config.metaDomainVerification) {
    otherMeta["facebook-domain-verification"] = config.metaDomainVerification;
  }

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default:
        "Full-Stack, Flutter & AI Engineering Internship in Ahmedabad | Emperor Smart Solutions",
      template: "%s | Emperor Smart Solutions",
    },
    description:
      "Apply free (₹0) for Emperor Smart Solutions' in-office Full-Stack (MERN), Flutter, Next.js & AI/ML industrial internship in Navrangpura, Ahmedabad. ₹30,000 all-inclusive program with real-world live projects, verified GTU/HR experience certificate & LOR, senior mentorship, and job placement help.",
    keywords: [
      "MERN Stack Internship Ahmedabad",
      "Flutter Internship Ahmedabad",
      "AI ML Internship Ahmedabad",
      "Full Stack Developer Internship Navrangpura",
      "GTU Final Year Project Internship Ahmedabad",
      "Industrial IT Internship with Placement Ahmedabad",
      "Next.js NestJS Internship Gujarat",
      "Emperor Smart Solutions Internship",
    ],
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: siteUrl,
      siteName: "Emperor Smart Solutions",
      title: "Full-Stack, Mobile & AI Internship in Ahmedabad — Apply Free (₹0)",
      description:
        "Ship real-world MERN, Flutter & AI/ML production projects with senior mentors in Navrangpura, Ahmedabad. ₹30,000 all-inclusive (post-selection) with Verified Certificate, LOR & Job Placement Help.",
    },
    twitter: {
      card: "summary_large_image",
      title: "Full-Stack, Mobile & AI Internship | Emperor Smart Solutions Ahmedabad",
      description:
        "Apply free (₹0). Real-world live projects (MERN, Flutter, AI/ML), Verified Certificate & LOR, and Dedicated Job Placement Help.",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: config.googleSiteVerification
      ? { google: config.googleSiteVerification }
      : undefined,
    other: Object.keys(otherMeta).length > 0 ? otherMeta : undefined,
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/logo.webp", type: "image/webp" },
      ],
      shortcut: "/icon.svg",
      apple: "/icon.svg",
    },
  };
}

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700&family=Outfit:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

const FIRST_LOAD_BOOTSTRAP_SCRIPT = `
(function(){
  try {
    // 1. Load Google Fonts stylesheet non-blocking (avoids blocking first-load hydration)
    if (!document.getElementById('ess-gfonts')) {
      var l = document.createElement('link');
      l.id = 'ess-gfonts';
      l.rel = 'stylesheet';
      l.href = ${JSON.stringify(GOOGLE_FONTS_HREF)};
      document.head.appendChild(l);
    }

    // 2. Capture clicks/taps on Break-Glass before React finishes hydrating (zero dead clicks)
    function bufferTap(x, y, target) {
      if (window.__essHydrated) return;
      var el = target && target.nodeType === 3 ? target.parentElement : target;
      if (!el || !el.closest) return;
      var gate = el.closest('[data-glass-gate="true"]');
      if (!gate) return;
      window.__essPendingGlassTap = {
        x: typeof x === 'number' && x > 0 ? x : window.innerWidth * 0.5,
        y: typeof y === 'number' && y > 0 ? y : window.innerHeight * 0.46,
        ts: Date.now()
      };
      document.documentElement.dataset.glassPending = '1';
    }
    document.addEventListener('click', function(e) {
      bufferTap(e.clientX, e.clientY, e.target);
    }, true);
    document.addEventListener('touchend', function(e) {
      var t = e.changedTouches && e.changedTouches[0];
      bufferTap(t ? t.clientX : 0, t ? t.clientY : 0, e.target);
    }, { capture: true, passive: true });

    // 3. Auto-recover once if an in-app browser restores stale HTML after a deploy (ChunkLoadError / 404 chunk)
    function recoverStaleChunk() {
      try {
        var now = Date.now();
        var last = Number(sessionStorage.getItem('__ess_chunk_reload') || '0');
        if (now - last > 15000) {
          sessionStorage.setItem('__ess_chunk_reload', String(now));
          window.location.reload();
        }
      } catch (_) {}
    }
    window.addEventListener('error', function(e) {
      var el = e && e.target;
      var src = el && (el.src || el.href);
      if (typeof src === 'string' && src.indexOf('/_next/static/') !== -1) {
        recoverStaleChunk();
      }
    }, true);
    window.addEventListener('unhandledrejection', function(e) {
      var msg = String((e && e.reason && (e.reason.message || e.reason.name)) || '');
      if (msg.indexOf('ChunkLoadError') !== -1 || msg.indexOf('Loading chunk') !== -1) {
        recoverStaleChunk();
      }
    });
  } catch (_) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const marketingConfig = await getPublicMarketingConfigServer();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" as="style" href={GOOGLE_FONTS_HREF} />
        <script dangerouslySetInnerHTML={{ __html: FIRST_LOAD_BOOTSTRAP_SCRIPT }} />
        <noscript>
          <link href={GOOGLE_FONTS_HREF} rel="stylesheet" />
        </noscript>
      </head>
      <body className="min-h-screen bg-black font-sans antialiased">
        <TrackingScripts config={marketingConfig} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
