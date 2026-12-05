"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { apiClient, uploadDocument } from "@/lib/api";
import { GlassShatterOverlay, type GlassState } from "@/components/ui/glass-shatter-hero";
import { PendulumApplicationForm } from "@/components/ui/pendulum-application-form";
import { TechStackSpotlight } from "@/components/ui/tech-stack-spotlight";
import {
  captureAttributionFromUrl,
  generateMetaEventId,
  getStoredAttribution,
  shouldBypassBreakGlass,
  trackMetaFunnelEvent,
} from "@/lib/marketing";
import {
  Gender,
  EducationCategory,
  GradingSystem,
  DocumentType,
} from "@recruitment/shared";
import { CheckCircle2, Search, RotateCcw } from "lucide-react";

const MIDDLE_TILES = [
  {
    image: "/scenes/scene-projects.jpg",
    title: "Real-World Projects",
    sub: "Live Web, Mobile & AI Apps",
    position: "object-[center_25%]",
  },
  {
    image: "/scenes/scene-certificate.jpg",
    title: "Verified Certificate & LOR",
    sub: "GTU, College & HR Valid",
    position: "object-center",
  },
];

const BOTTOM_TILES = [
  {
    image: "/scenes/scene-placement.jpg",
    title: "Job Placement",
    sub: "Mocks & PPO",
    position: "object-[center_20%]",
  },
  {
    image: "/scenes/scene-mentorship.jpg",
    title: "Mentorship",
    sub: "Senior Devs",
    position: "object-[center_20%]",
  },
  {
    image: "/scenes/scene-office.jpg",
    title: "Cloud & Office",
    sub: "Ahmedabad",
    position: "object-center",
  },
];

interface InternshipPortalClientProps {
  skipBreakGlassForAds: boolean;
  programValueInr: number;
}

export function InternshipPortalClient({
  skipBreakGlassForAds,
  programValueInr,
}: InternshipPortalClientProps) {
  const [heroGlassState, setHeroGlassState] = useState<GlassState>("intact");

  const viewContentFiredRef = useRef(false);
  const startAppFiredRef = useRef(false);

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // SECTION 1: Personal Details
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<Gender | "">("");

  // SECTION 2: Contact Information
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");

  // SECTION 3: Education
  const [degreeName, setDegreeName] = useState("B.Tech / B.E (Computer Science & Engineering)");
  const [institutionName, setInstitutionName] = useState("");
  const [passingYear, setPassingYear] = useState<number>(new Date().getFullYear());

  // SECTION 4: Documents
  const [resumeDocId, setResumeDocId] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [isUploadingResume, setIsUploadingResume] = useState(false);

  const [profilePhotoDocId, setProfilePhotoDocId] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // SECTION 5: Declarations & Consents
  const [accuracyConfirmed, setAccuracyConfirmed] = useState(true);
  const [whatsappConsent, setWhatsappConsent] = useState(true);

  const isSiteRevealed = heroGlassState === "shattering" || heroGlassState === "broken";

  // Capture attribution & optionally bypass Break-Glass for Meta Ads / ?direct=1 A/B tests
  useEffect(() => {
    captureAttributionFromUrl();
    if (shouldBypassBreakGlass(skipBreakGlassForAds)) {
      setHeroGlassState("broken");
    }
  }, [skipBreakGlassForAds]);

  // Auto-fire deduplicated ViewContent (Pixel + Server CAPI) when internship details reveal
  useEffect(() => {
    if (isSiteRevealed && !viewContentFiredRef.current) {
      viewContentFiredRef.current = true;
      trackMetaFunnelEvent("ViewContent", {
        customData: {
          content_name: "Full-Stack, Mobile & AI Engineering Internship",
          content_category: "Internship Program",
          value: programValueInr,
          currency: "INR",
        },
      });
    }
  }, [isSiteRevealed, programValueInr]);

  const handleStepAdvance = (fromStep: number, toStep: number) => {
    // Fire StartApplication once when candidate completes Step 1 (WhatsApp Number) -> Step 2 (Full Name)
    if (fromStep === 0 && toStep >= 1 && !startAppFiredRef.current) {
      startAppFiredRef.current = true;
      const cleanWa = whatsappNumber.replace(/\D/g, "").slice(0, 10);
      trackMetaFunnelEvent("StartApplication", {
        phone: cleanWa.length === 10 ? cleanWa : undefined,
        customData: {
          content_name: "Internship Application Started",
          step_completed: "whatsapp_number",
          value: programValueInr,
          currency: "INR",
        },
      });
    }
  };

  const handleReplayGlass = () => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setHeroGlassState("intact");
  };

  // Resume Upload Handler
  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      alert("Please upload a valid PDF document for your Resume.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5 MB limit.");
      return;
    }

    try {
      setIsUploadingResume(true);
      const data = await uploadDocument(file, DocumentType.RESUME);
      setResumeDocId(data.storageKey);
      setResumeFileName(file.name);
    } catch (err: any) {
      alert(`Resume upload failed: ${err.message}`);
    } finally {
      setIsUploadingResume(false);
    }
  };

  // Profile Photo Upload Handler
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Photo exceeds 5 MB limit.");
      return;
    }

    try {
      setIsUploadingPhoto(true);
      const data = await uploadDocument(file, DocumentType.PROFILE_PHOTO);
      setProfilePhotoDocId(data.storageKey);
      setPhotoPreview(URL.createObjectURL(file));
    } catch (err: any) {
      alert(`Photo upload failed: ${err.message}`);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Form Submission (Exact Backend Contract Preserved + Deduplicated Meta Lead Pixel & CAPI)
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim() || !dob) {
      setErrorMessage("Please provide your Full Name and Date of Birth.");
      return;
    }
    if (!gender) {
      setErrorMessage("Gender selection is compulsory to proceed.");
      return;
    }

    const cleanWa = whatsappNumber.replace(/\D/g, "");
    if (cleanWa.length !== 10) {
      setErrorMessage("WhatsApp Number must be exactly 10 numeric digits.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!institutionName.trim()) {
      setErrorMessage("Please enter your College / University name.");
      return;
    }

    if (!resumeDocId) {
      setErrorMessage("Please upload your Resume / CV (PDF format).");
      return;
    }

    if (!profilePhotoDocId) {
      setErrorMessage("Please upload your Profile Photo (JPG, PNG, or WEBP).");
      return;
    }

    if (!accuracyConfirmed) {
      setErrorMessage("Please acknowledge the declaration to proceed.");
      return;
    }

    setIsSubmitting(true);

    // Shared event_id guarantees 1:1 Browser Pixel <-> Server CAPI deduplication on Meta
    const leadEventId = generateMetaEventId("lead");
    const attribution = getStoredAttribution();

    try {
      const payload = {
        fullName: fullName.trim(),
        fatherName: "N/A",
        motherName: "N/A",
        dateOfBirth: dob,
        gender,
        mobileNumber: cleanWa,
        whatsappNumber: cleanWa,
        email: email.trim().toLowerCase(),
        currentAddress: { street: "N/A", city: "N/A", state: "N/A", pinCode: "000000" },
        permanentAddress: { street: "N/A", city: "N/A", state: "N/A", pinCode: "000000" },
        isSameAddress: true,
        profilePhotoDocId,
        education: [
          {
            qualificationType: EducationCategory.GRADUATION,
            degreeName: degreeName || "B.Tech / Degree",
            institutionName: institutionName.trim(),
            universityOrBoard: "University / State Board",
            specialization: "Engineering / Computer Applications",
            passingYear: Number(passingYear) || new Date().getFullYear(),
            gradingSystem: GradingSystem.PERCENTAGE,
          },
        ],
        isFresher: true,
        technicalSkills: [
          "AI/ML Engineering",
          "MERN Stack",
          "Flutter",
          "PostgreSQL",
          "Database Logic",
        ],
        professionalSkills: ["Analytical Thinking", "Problem Solving", "Teamwork"],
        languagesKnown: ["English", "Hindi"],
        noticePeriodDays: 0,
        currentEmploymentStatus: "Student / Graduate",
        preferredJobLocation: "Hybrid / Remote / Office",
        expectedSalary: 0,
        resumeDocId,
        accuracyConfirmed: true,
        recruitmentProcessingConsent: true,
        privacyPolicyAcknowledged: true,
        whatsappConsent,
        metaTracking: {
          ...attribution,
          eventId: leadEventId,
        },
      };

      const res = await apiClient("/applications/submit", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      // Fire Browser Meta Pixel Lead with the exact same eventId (Server CAPI already fired from /applications/submit)
      trackMetaFunnelEvent("Lead", {
        eventId: leadEventId,
        skipServerRelay: true,
        customData: {
          content_name: "Full-Stack, Mobile & AI Engineering Internship",
          content_category: "Internship Program",
          predicted_ltv: programValueInr,
          currency: "INR",
          application_code: res?.applicationCode,
        },
      });

      setSubmissionSuccess(res);
    } catch (err: any) {
      setErrorMessage(
        err.message || "Failed to submit application. Please check details and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`bg-black text-white flex flex-col font-sans selection:bg-blue-600 selection:text-white ${
        isSiteRevealed
          ? "min-h-[100svh] lg:h-[100svh] lg:overflow-hidden"
          : "h-[100svh] overflow-hidden"
      }`}
    >
      {/* FULL-SCREEN PURE-BLACK BREAK-GLASS GATE */}
      <GlassShatterOverlay glassState={heroGlassState} onStateChange={setHeroGlassState} />

      {isSiteRevealed && (
        <div className="flex flex-col flex-1 min-h-0 lg:h-full">
          {/* MINIMAL SLIM TOP BAR */}
          <header className="border-b border-zinc-900 bg-black/95 backdrop-blur-md shrink-0 z-40">
            <div className="max-w-6xl mx-auto px-3 sm:px-5 h-11 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src="/logo.webp"
                  alt="Emperor Smart Solutions"
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span className="font-extrabold text-sm tracking-tight truncate">
                  Emperor <span className="text-blue-400">Smart Solutions</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <a
                  href="#apply-form-panel"
                  className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-extrabold transition active:scale-95"
                >
                  Apply Free ↓
                </a>
                {heroGlassState === "broken" && (
                  <button
                    type="button"
                    onClick={handleReplayGlass}
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white hover:border-zinc-600 text-[11px] font-semibold transition"
                  >
                    <RotateCcw className="w-3 h-3" /> Replay Glass
                  </button>
                )}
                <Link
                  href="/track"
                  className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 hover:text-white hover:border-blue-500 text-[11px] font-semibold transition"
                >
                  <Search className="w-3 h-3 text-blue-400" />
                  <span className="hidden xs:inline sm:inline">Track Status</span>
                  <span className="sm:hidden">Track</span>
                </Link>
              </div>
            </div>
          </header>

          {/* SINGLE MINIMAL ALL-IN-ONE CARD (FITS 100% IN 1 SCREEN ON DESKTOP) */}
          <main className="flex-1 min-h-0 flex items-center justify-center px-3 sm:px-5 py-2">
            <div className="w-full max-w-6xl lg:h-full lg:max-h-[600px] rounded-2xl sm:rounded-3xl bg-black border border-zinc-800/90 shadow-[0_0_80px_rgba(37,99,235,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {/* LEFT SIDE: BIG ₹30,000 HERO CARD + KINETIC STACK SPOTLIGHT + 5 EDITORIAL SCENES */}
              <div className="lg:col-span-5 p-3 sm:p-3.5 border-b lg:border-b-0 lg:border-r border-zinc-800/80 bg-black flex flex-col gap-2 min-h-0 lg:h-full">
                {/* Clean Minimal Program Header */}
                <div className="flex items-center justify-between gap-2 px-0.5 shrink-0">
                  <div className="min-w-0">
                    <h2 className="text-sm font-black tracking-tight text-white truncate leading-tight">
                      Full-Stack, Mobile &amp; AI Internship
                    </h2>
                    <p className="text-[10px] text-zinc-400 truncate">
                      Emperor Smart Solutions, Navrangpura, Ahmedabad
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[10px] font-bold shrink-0">
                    Apply Free (₹0)
                  </span>
                </div>

                {/* ROW 1: BIG FEATURED ₹30,000 CARD WITH SUBTLE METALLIC LIGHT SWEEP */}
                <div
                  className="animate-card-rise group relative rounded-2xl overflow-hidden bg-zinc-950 border border-white/15 hover:border-emerald-400/45 h-44 sm:h-48 lg:h-[40%] lg:min-h-[168px] shrink-0 transition-colors duration-300"
                  style={{ animationDelay: "60ms" }}
                >
                  <img
                    src="/scenes/scene-fee.jpg"
                    alt="₹30,000 All-Inclusive Program Fee — Apply Free (₹0)"
                    className="w-full h-full object-cover object-[center_45%] transition-transform duration-700 ease-out select-none group-hover:scale-105"
                  />
                  <div
                    className="animate-metallic-sheen absolute inset-y-0 left-0 w-1/3 pointer-events-none"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, rgba(255,255,255,0.11), transparent)",
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent pt-10 pb-2.5 px-3.5 flex items-end justify-between gap-2 pointer-events-none">
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-black text-white leading-tight drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                        ₹{programValueInr.toLocaleString("en-IN")} Program Fee
                      </div>
                      <div className="text-[11px] font-medium text-zinc-300 leading-tight mt-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                        All-Inclusive, Installments Available
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-bold text-zinc-200 shrink-0 backdrop-blur-sm">
                      Post-Selection
                    </span>
                  </div>
                </div>

                {/* 3D KINETIC SPOTLIGHT TECH STACK RAIL */}
                <div className="animate-card-rise shrink-0" style={{ animationDelay: "140ms" }}>
                  <TechStackSpotlight />
                </div>

                {/* LOWER BENTO: 5 OTHER EDITORIAL SCENE CARDS BELOW (2+2+1 WIDE ON MOBILE, 2+3 ON TABLET/DESKTOP) */}
                <div className="flex-1 min-h-0 flex flex-col gap-2">
                  {/* Row 2: 2 Medium Full-Bleed Scenes */}
                  <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
                    {MIDDLE_TILES.map((tile, idx) => (
                      <div
                        key={tile.title}
                        style={{ animationDelay: `${210 + idx * 70}ms` }}
                        className="animate-card-rise group relative rounded-xl overflow-hidden bg-zinc-950 border border-white/10 hover:border-white/30 aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-full transition-colors duration-300"
                      >
                        <img
                          src={tile.image}
                          alt={`${tile.title} — ${tile.sub}`}
                          className={`w-full h-full object-cover transition-transform duration-700 ease-out select-none group-hover:scale-105 ${tile.position}`}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent pt-8 pb-2 px-2.5 pointer-events-none">
                          <div className="text-[11px] font-extrabold text-white leading-tight truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                            {tile.title}
                          </div>
                          <div className="text-[10px] font-medium text-zinc-300/90 leading-tight truncate mt-0.5">
                            {tile.sub}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Row 3: 2-Col + Full-Width Banner on Mobile (< sm) for Spacious Photos, 3-Col Bento on sm+/lg */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 flex-1 min-h-0">
                    {BOTTOM_TILES.map((tile, idx) => {
                      const isLastMobileWide = idx === BOTTOM_TILES.length - 1;
                      return (
                        <div
                          key={tile.title}
                          style={{ animationDelay: `${340 + idx * 70}ms` }}
                          className={`animate-card-rise group relative rounded-xl overflow-hidden bg-zinc-950 border border-white/10 hover:border-white/30 lg:aspect-auto lg:h-full transition-colors duration-300 ${
                            isLastMobileWide
                              ? "col-span-2 sm:col-span-1 aspect-[21/9] sm:aspect-[4/3]"
                              : "aspect-[4/3]"
                          }`}
                        >
                          <img
                            src={tile.image}
                            alt={`${tile.title} — ${tile.sub}`}
                            className={`w-full h-full object-cover transition-transform duration-700 ease-out select-none group-hover:scale-105 ${tile.position}`}
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent pt-7 pb-2 px-2.5 sm:px-2 pointer-events-none">
                            <div className="text-[11px] font-extrabold text-white leading-tight truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                              {tile.title}
                            </div>
                            <div className="text-[10px] font-medium text-zinc-300/90 leading-tight truncate">
                              {isLastMobileWide ? (
                                <>
                                  <span className="sm:hidden">Navrangpura, Ahmedabad</span>
                                  <span className="hidden sm:inline">{tile.sub}</span>
                                </>
                              ) : (
                                tile.sub
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT SIDE: PENDULUM STEP-BY-STEP APPLICATION FORM */}
              <div
                id="apply-form-panel"
                className="lg:col-span-7 bg-black flex flex-col justify-center min-h-0 lg:h-full scroll-mt-14"
              >
                {submissionSuccess ? (
                  <div className="p-6 sm:p-8 py-10 text-center space-y-5">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-white">Application Submitted!</h2>
                      <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                        Registered successfully in the Emperor Smart Solutions portal.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-zinc-950 border border-blue-500/30 max-w-sm mx-auto">
                      <p className="text-[11px] uppercase tracking-widest text-blue-400 font-bold">
                        Official Application ID
                      </p>
                      <p className="text-2xl sm:text-3xl font-mono font-black text-white mt-1.5 select-all">
                        {submissionSuccess.applicationCode}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-1.5">
                        Save this code to track your interview &amp; status.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-sm mx-auto pt-2">
                      <Link
                        href="/track"
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition"
                      >
                        <Search className="w-3.5 h-3.5" /> Track Status
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSubmissionSuccess(null)}
                        className="w-full px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-xs font-bold transition"
                      >
                        Submit Another
                      </button>
                    </div>
                  </div>
                ) : (
                  <PendulumApplicationForm
                    whatsappNumber={whatsappNumber}
                    setWhatsappNumber={setWhatsappNumber}
                    fullName={fullName}
                    setFullName={setFullName}
                    email={email}
                    setEmail={setEmail}
                    dob={dob}
                    setDob={setDob}
                    gender={gender}
                    setGender={setGender}
                    degreeName={degreeName}
                    setDegreeName={setDegreeName}
                    institutionName={institutionName}
                    setInstitutionName={setInstitutionName}
                    passingYear={passingYear}
                    setPassingYear={setPassingYear}
                    resumeDocId={resumeDocId}
                    resumeFileName={resumeFileName}
                    isUploadingResume={isUploadingResume}
                    onResumeUpload={handleResumeUpload}
                    profilePhotoDocId={profilePhotoDocId}
                    photoPreview={photoPreview}
                    isUploadingPhoto={isUploadingPhoto}
                    onPhotoUpload={handlePhotoUpload}
                    accuracyConfirmed={accuracyConfirmed}
                    setAccuracyConfirmed={setAccuracyConfirmed}
                    whatsappConsent={whatsappConsent}
                    setWhatsappConsent={setWhatsappConsent}
                    isSubmitting={isSubmitting}
                    errorMessage={errorMessage}
                    setErrorMessage={setErrorMessage}
                    onSubmitForm={() => handleSubmit()}
                    onStepAdvance={handleStepAdvance}
                  />
                )}
              </div>
            </div>
          </main>

          {/* ULTRA-MINIMAL 1-LINE FOOTER */}
          <footer className="border-t border-zinc-900 bg-black py-1.5 px-4 text-center text-[10px] text-zinc-500 shrink-0">
            © {new Date().getFullYear()} Emperor Smart Solutions Pvt. Ltd. • Navrangpura, Ahmedabad
          </footer>
        </div>
      )}
    </div>
  );
}
