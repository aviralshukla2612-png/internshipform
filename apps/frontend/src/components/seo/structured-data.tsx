import React from "react";

interface InternshipStructuredDataProps {
  siteUrl: string;
  programValueInr: number;
}

export function InternshipStructuredData({
  siteUrl,
  programValueInr,
}: InternshipStructuredDataProps) {
  const cleanUrl = siteUrl.replace(/\/$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${cleanUrl}/#organization`,
        name: "Emperor Smart Solutions Pvt. Ltd.",
        url: cleanUrl,
        logo: `${cleanUrl}/logo.webp`,
        telephone: "+91-63591-20081",
        address: {
          "@type": "PostalAddress",
          streetAddress: "202, Shitiratna Complex, Law Garden",
          addressLocality: "Ahmedabad",
          addressRegion: "Gujarat",
          postalCode: "380009",
          addressCountry: "IN",
        },
      },
      {
        "@type": "LocalBusiness",
        "@id": `${cleanUrl}/#localbusiness`,
        name: "Emperor Smart Solutions — Software Engineering & AI Internship",
        url: cleanUrl,
        image: `${cleanUrl}/opengraph-image`,
        telephone: "+91-63591-20081",
        priceRange: `₹${programValueInr.toLocaleString("en-IN")}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: "202, Shitiratna Complex, Law Garden",
          addressLocality: "Ahmedabad",
          addressRegion: "Gujarat",
          postalCode: "380009",
          addressCountry: "IN",
        },
      },
      {
        "@type": "Course",
        "@id": `${cleanUrl}/#course`,
        name: "Full-Stack, Mobile & AI Engineering Industrial Internship",
        description:
          "Hands-on in-office industrial software engineering internship in Navrangpura, Ahmedabad covering MERN Stack, Flutter, Next.js, NestJS, AI & ML, Python, TypeScript, PostgreSQL, and Docker. Includes real-world live production projects, verified company-sealed experience certificate & LOR (valid for GTU and university credits), senior engineer mentorship, and dedicated job placement assistance.",
        provider: {
          "@id": `${cleanUrl}/#organization`,
        },
        educationalCredentialAwarded:
          "Verified Industrial Internship & Project Experience Certificate + Letter of Recommendation (LOR)",
        teaches: [
          "MERN Stack Development",
          "Flutter Mobile App Development",
          "Next.js & React",
          "NestJS & Node.js",
          "Applied AI & Machine Learning",
          "Python Programming",
          "TypeScript",
          "PostgreSQL Database Design",
          "Docker & Linux VPS Deployment",
        ],
        offers: {
          "@type": "Offer",
          category: "Paid Industrial Internship",
          priceCurrency: "INR",
          price: programValueInr,
          availability: "https://schema.org/InStock",
          url: cleanUrl,
        },
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: "onsite",
          location: {
            "@type": "Place",
            name: "Emperor Smart Solutions Corporate Office",
            address: {
              "@type": "PostalAddress",
              streetAddress: "202, Shitiratna Complex, Law Garden",
              addressLocality: "Ahmedabad",
              addressRegion: "Gujarat",
              postalCode: "380009",
              addressCountry: "IN",
            },
          },
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${cleanUrl}/#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: `Why is the internship program fee ₹${programValueInr.toLocaleString("en-IN")} and what is included?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `The all-inclusive ₹${programValueInr.toLocaleString("en-IN")} fee covers real-world live production projects (MERN, Flutter, Next.js, AI & ML, PostgreSQL, Docker), in-office senior engineer mentorship and daily Git PR reviews in Navrangpura, Ahmedabad, cloud VPS hosting, an official company-sealed Verified Experience Certificate + LOR valid for GTU/university credits and HR verification, and dedicated job placement help (ATS resume, mock interviews, IT referrals, and PPO track).`,
            },
          },
          {
            "@type": "Question",
            name: "Is there any fee to apply online?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "No. Applying online and attending the screening interview is 100% free (₹0). Program fee enrollment and installment options apply only after selection.",
            },
          },
          {
            "@type": "Question",
            name: "Is the internship certificate accepted by GTU and colleges?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Emperor Smart Solutions Pvt. Ltd. issues an official company-sealed Internship Completion Certificate, Project Experience Letter, and Letter of Recommendation (LOR) valid for GTU/university credits and corporate HR verification.",
            },
          },
          {
            "@type": "Question",
            name: "Does the internship include job placement assistance?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes. Every intern receives ATS resume and GitHub/LinkedIn optimization, 1-on-1 technical and HR mock interviews, direct referrals to Ahmedabad and pan-India IT hiring partners, and Pre-Placement Offer (PPO) consideration.",
            },
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Server-rendered semantic summary for Googlebot & screen readers (zero visual impact on Break-Glass UI) */}
      <section className="sr-only" aria-label="Emperor Smart Solutions Internship Overview">
        <h1>
          Full-Stack, Mobile &amp; AI Engineering Internship in Ahmedabad — Emperor Smart Solutions
        </h1>
        <p>
          Join Emperor Smart Solutions Pvt. Ltd. at 202, Shitiratna Complex, Law Garden, Ahmedabad
          (Contact: +91 63591 20081) for an intensive in-office industrial software engineering
          internship. Apply online free (₹0). Complete all-inclusive post-selection program fee: ₹
          {programValueInr.toLocaleString("en-IN")} (installments available).
        </p>
        <h2>Technologies &amp; Languages Covered</h2>
        <p>
          MERN Stack, Flutter (iOS &amp; Android), Next.js, NestJS, AI &amp; ML, Python, TypeScript,
          React, Node.js, PostgreSQL, and Docker Cloud DevOps.
        </p>
        <h2>What Is Included Inside the ₹{programValueInr.toLocaleString("en-IN")} Program</h2>
        <ul>
          <li>Real-World Live Production Projects — ship scalable Web, Mobile, and AI applications</li>
          <li>
            Verified Experience Certificate &amp; Letter of Recommendation (LOR) — valid for GTU,
            universities, and HR checks
          </li>
          <li>
            Dedicated Job Placement Help — ATS resume polish, mock interviews, IT hiring referrals,
            and PPO track
          </li>
          <li>In-Office Senior Engineer Mentorship — daily agile sprints and Git PR code reviews</li>
          <li>Cloud VPS Hosting &amp; Navrangpura Ahmedabad Corporate Workspace Access</li>
        </ul>
      </section>
    </>
  );
}
