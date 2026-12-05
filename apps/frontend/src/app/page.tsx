import React from "react";
import { getPublicMarketingConfigServer } from "@/lib/marketing-server";
import { InternshipStructuredData } from "@/components/seo/structured-data";
import { InternshipPortalClient } from "@/components/internship-portal-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const config = await getPublicMarketingConfigServer();

  return (
    <>
      <InternshipStructuredData
        siteUrl={config.companyWebsite}
        programValueInr={config.metaProgramValueInr}
      />
      <InternshipPortalClient
        skipBreakGlassForAds={config.metaSkipBreakGlassForAds}
        programValueInr={config.metaProgramValueInr}
      />
    </>
  );
}
