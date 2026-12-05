import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { TrackingScripts } from "@/components/marketing/tracking-scripts";
import { getPublicMarketingConfigServer } from "@/lib/marketing-server";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-display",
  display: "swap",
});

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const marketingConfig = await getPublicMarketingConfigServer();

  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${outfit.variable}`}>
      <body className="min-h-screen bg-black font-sans antialiased">
        <TrackingScripts config={marketingConfig} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
