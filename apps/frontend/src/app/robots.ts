import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://internship.emperorsmartsolutions.com"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/jobs", "/track"],
        disallow: [
          "/dashboard",
          "/applications",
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
          "/api/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
