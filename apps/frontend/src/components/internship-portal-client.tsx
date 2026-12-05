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
import {
  CheckCircle2,
  Search,
  RotateCcw,
  Code2,
  Award,
  Briefcase,
  Users,
  MapPin,
} from "lucide-react";

const PROGRAM_HIGHLIGHTS = [
  {
    icon: Code2,
    color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    title: "Real-World Projects",
    desc: "Live Web, Mobile & AI apps",
  },
  {
    icon: Award,
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    title: "Verified Certificate & LOR",
    desc: "GTU, College & HR Valid",
  },
  {
    icon: Briefcase,
    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    title: "Job Placement Help",
    desc: "Resume, Mocks, Referrals & PPO",
  },
  {
    icon: Users,
    color: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    title: "In-Office Mentorship",
    desc: "Daily Sprints & PR Reviews",
  },
  {
    icon: MapPin,
    color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    title: "Cloud & Ahmedabad Office",
    desc: "202, Shitiratna, Navrangpura",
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
          {/* MINIMAL SLIM TOP BAR (ENLARGED LOGO ONLY — NO WORDING) */}
          <header className="border-b border-zinc-900 bg-black/95 backdrop-blur-md shrink-0 z-40">
            <div className="max-w-6xl mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-3">
              <div className="flex items-center shrink-0">
                <img
                  src="/logo.webp"
                  alt="Emperor Smart Solutions"
                  className="h-8 sm:h-9 w-auto object-contain shrink-0 select-none"
                />
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 hover:text-white hover:border-blue-500 text-[11px] font-semibold transition"
                >
                  <Search className="w-3 h-3 text-blue-400" />
                  <span className="hidden sm:inline">Track Status</span>
                  <span className="sm:hidden">Track</span>
                </Link>
              </div>
            </div>
          </header>

          {/* MAIN CONTENT: BIG FULL-WIDTH PENDULUM FORM ON TOP + CLEAN IMAGE-FREE PROGRAM DETAILS BELOW */}
          <main className="flex-1 min-h-0 flex flex-col justify-center gap-2.5 sm:gap-3 px-3 sm:px-6 py-2.5 max-w-6xl mx-auto w-full">
            {/* UPPER HERO: EXPANDED FULL-WIDTH PENDULUM APPLICATION FORM */}
            <section
              id="apply-form-panel"
              className="flex-1 min-h-[470px] sm:min-h-[500px] lg:min-h-0 lg:max-h-[600px] w-full rounded-2xl sm:rounded-3xl bg-black border border-zinc-800/90 shadow-[0_0_90px_rgba(37,99,235,0.09)] flex flex-col justify-center relative z-20"
            >
              {submissionSuccess ? (
                <div className="p-6 sm:p-10 text-center space-y-5">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Application Submitted!
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                      Registered successfully in the Emperor Smart Solutions portal.
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-zinc-950 border border-blue-500/30 max-w-sm mx-auto">
                    <p className="text-[11px] uppercase tracking-widest text-blue-400 font-bold">
                      Official Application ID
                    </p>
                    <p className="text-2xl sm:text-3xl font-mono font-bold text-white mt-1.5 select-all">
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
            </section>

            {/* LOWER DETAILS PANEL: ALL PROGRAM DETAILS CLEANLY WITHOUT IMAGES */}
            <section className="animate-card-rise relative z-10 shrink-0 rounded-2xl bg-zinc-950/95 border border-zinc-800/85 px-4 sm:px-5 py-3 sm:py-3.5 space-y-2.5">
              {/* Top Row: Program Fee Summary + 3D Kinetic Tech Stack Spotlight */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                      ₹{programValueInr.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] font-medium text-zinc-400">
                      All-Inclusive (Post-Selection)
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[10px] font-semibold">
                    Apply Free (₹0)
                  </span>
                  <span className="text-[11px] text-zinc-500 hidden sm:inline">
                    Installments Available
                  </span>
                </div>

                <div className="w-full lg:w-[360px] xl:w-[400px] shrink-0">
                  <TechStackSpotlight />
                </div>
              </div>

              {/* Bottom Row: 5 Image-Free Program Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-2.5 border-t border-zinc-800/75">
                {PROGRAM_HIGHLIGHTS.map((item, idx) => {
                  const Icon = item.icon;
                  const isLast = idx === PROGRAM_HIGHLIGHTS.length - 1;
                  return (
                    <div
                      key={item.title}
                      className={`flex items-start gap-2 min-w-0 ${
                        isLast ? "col-span-2 sm:col-span-1" : ""
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${item.color}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-white leading-tight truncate">
                          {item.title}
                        </div>
                        <div className="text-[10px] text-zinc-400 leading-snug truncate mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </main>

          {/* ULTRA-MINIMAL 1-LINE FOOTER */}
          <footer className="border-t border-zinc-900 bg-black py-1.5 px-4 text-center text-[10px] text-zinc-500 shrink-0">
            © {new Date().getFullYear()} Emperor Smart Solutions Pvt. Ltd. | 202, Shitiratna
            Complex, Panchvati, Navrangpura, Ahmedabad - 380009
          </footer>
        </div>
      )}
    </div>
  );
}
