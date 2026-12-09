"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { apiClient, getApiBaseUrl, uploadDocument } from "@/lib/api";
import { GlassShatterOverlay, type GlassState } from "@/components/ui/glass-shatter-hero";
import { PendulumApplicationForm } from "@/components/ui/pendulum-application-form";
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
} from "lucide-react";

const PARTIAL_STEP_LABELS: Record<number, string> = {
  1: "Number",
  2: "Name",
  3: "Email",
  4: "Personal",
  5: "Education",
  6: "Upload",
};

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
  const maxStepReachedRef = useRef(1);
  const lastCapturedSigRef = useRef("");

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

  // Keep latest form snapshot in ref for zero-lag beacon/debounce partial-lead capture
  const latestFormRef = useRef({
    whatsappNumber,
    fullName,
    email,
    dob,
    gender,
    degreeName,
    institutionName,
    passingYear,
    submissionSuccess,
  });
  latestFormRef.current = {
    whatsappNumber,
    fullName,
    email,
    dob,
    gender,
    degreeName,
    institutionName,
    passingYear,
    submissionSuccess,
  };

  const capturePartialLeadSnapshot = useCallback(
    (overrideStep?: number, useBeacon = false) => {
      const state = latestFormRef.current;
      if (state.submissionSuccess) return;

      const cleanWa = state.whatsappNumber.replace(/\D/g, "").slice(0, 10);
      if (cleanWa.length !== 10) return;

      if (overrideStep && overrideStep > maxStepReachedRef.current) {
        maxStepReachedRef.current = Math.min(6, overrideStep);
      }
      const stepNum = maxStepReachedRef.current;
      const attribution = getStoredAttribution();
      const hasReachedEducation = stepNum >= 5 || Boolean(state.institutionName.trim());

      const payload: Record<string, unknown> = {
        whatsappNumber: cleanWa,
        lastStepReached: stepNum,
        lastStepLabel: PARTIAL_STEP_LABELS[stepNum] || "Number",
        ...(state.fullName.trim() ? { fullName: state.fullName.trim() } : {}),
        ...(state.email.trim() ? { email: state.email.trim().toLowerCase() } : {}),
        ...(state.dob ? { dateOfBirth: state.dob } : {}),
        ...(state.gender ? { gender: state.gender } : {}),
        ...(hasReachedEducation && state.degreeName ? { degreeName: state.degreeName } : {}),
        ...(state.institutionName.trim()
          ? { institutionName: state.institutionName.trim() }
          : {}),
        ...(hasReachedEducation && state.passingYear ? { passingYear: Number(state.passingYear) } : {}),
        ...(attribution.utmSource ? { utmSource: attribution.utmSource } : {}),
        ...(attribution.utmMedium ? { utmMedium: attribution.utmMedium } : {}),
        ...(attribution.utmCampaign ? { utmCampaign: attribution.utmCampaign } : {}),
        ...(attribution.utmContent ? { utmContent: attribution.utmContent } : {}),
        ...(attribution.utmTerm ? { utmTerm: attribution.utmTerm } : {}),
        ...(attribution.fbclid ? { fbclid: attribution.fbclid } : {}),
        ...(attribution.landingUrl || attribution.sourceUrl
          ? { landingUrl: attribution.landingUrl || attribution.sourceUrl }
          : {}),
      };

      const serialized = JSON.stringify(payload);
      if (serialized === lastCapturedSigRef.current) return;
      lastCapturedSigRef.current = serialized;

      const url = `${getApiBaseUrl()}/partial-leads/capture`;
      if (useBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        try {
          const blob = new Blob([serialized], { type: "application/json" });
          navigator.sendBeacon(url, blob);
          return;
        } catch {
          // Fallback to keepalive fetch below
        }
      }

      void fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: serialized,
        keepalive: true,
      }).catch(() => { });
    },
    [],
  );

  // Debounced auto-capture once a valid 10-digit WhatsApp number is entered (and as more fields are typed)
  useEffect(() => {
    if (submissionSuccess) return;
    const cleanWa = whatsappNumber.replace(/\D/g, "");
    if (cleanWa.length !== 10) return;

    const timer = window.setTimeout(() => {
      capturePartialLeadSnapshot();
    }, 1100);

    return () => window.clearTimeout(timer);
  }, [
    whatsappNumber,
    fullName,
    email,
    dob,
    gender,
    degreeName,
    institutionName,
    passingYear,
    submissionSuccess,
    capturePartialLeadSnapshot,
  ]);

  // Flush immediately via sendBeacon if user switches apps or closes tab right after entering their number
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        capturePartialLeadSnapshot(undefined, true);
      }
    };
    const handlePageHide = () => {
      capturePartialLeadSnapshot(undefined, true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [capturePartialLeadSnapshot]);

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
    // Capture partial lead progress immediately on every forward step transition
    capturePartialLeadSnapshot(Math.min(6, toStep + 1));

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
        resumeDocId: resumeDocId || undefined,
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
      className={`bg-black text-white flex flex-col font-sans selection:bg-blue-600 selection:text-white ${isSiteRevealed
        ? "min-h-[100svh] lg:h-[100svh] lg:overflow-hidden"
        : "h-[100svh] overflow-hidden"
        }`}
    >
      {/* FULL-SCREEN PURE-BLACK BREAK-GLASS GATE */}
      <GlassShatterOverlay glassState={heroGlassState} onStateChange={setHeroGlassState} />

      {isSiteRevealed && (
        <div className="flex flex-col flex-1 min-h-0 lg:h-full">
          {/* TOP HEADER WITH STACKED EMPEROR SMART SOLUTIONS BRAND LOCKUP */}
          <header className="border-b border-zinc-900 bg-black shrink-0 z-40">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 h-[66px] sm:h-[76px] flex items-center justify-between gap-3">
              <div className="group inline-flex flex-col items-center justify-center shrink-0 select-none">
                <div className="relative inline-flex items-center justify-center">
                  <span aria-hidden="true" className="logo-glow-aura" />
                  <img
                    src="/logo.webp"
                    alt="Emperor Smart Solutions"
                    className="relative z-10 h-8 sm:h-10 w-auto object-contain shrink-0"
                  />
                  <span aria-hidden="true" className="logo-chrome-shine z-20" />
                </div>
                <div className="logo-text-shine-wrap mt-[3px]">
                  <span
                    className="text-[9.5px] sm:text-[11px] font-bold uppercase text-zinc-200 leading-none tracking-[0.22em] sm:tracking-[0.24em] mr-[-0.22em] sm:mr-[-0.24em]"
                    style={{ fontFamily: "var(--font-brand)" }}
                  >
                    EMPEROR
                  </span>
                  <span
                    className="mt-[2px] text-[5px] sm:text-[6px] font-medium uppercase text-zinc-400 leading-none tracking-[0.15em] sm:tracking-[0.16em] mr-[-0.15em] sm:mr-[-0.16em]"
                    style={{ fontFamily: "var(--font-brand)" }}
                  >
                    SMART SOLUTIONS
                  </span>
                </div>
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

          {/* MAIN CONTENT: UNIFIED FULL-WIDTH PENDULUM CANVAS COVERING BOTH LEFT LIST & APPLICATION FORM */}
          <main className="flex-1 min-h-0 flex flex-col justify-center px-3 sm:px-6 py-2.5 sm:py-3 max-w-7xl mx-auto w-full">
            <section
              id="apply-form-panel"
              className="flex-1 lg:min-h-0 lg:max-h-[660px] w-full rounded-2xl sm:rounded-3xl bg-black border border-zinc-800/90 shadow-[0_0_40px_rgba(37,99,235,0.08)] flex flex-col justify-center relative z-20"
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
                      onClick={() => {
                        setSubmissionSuccess(null);
                        setWhatsappNumber("");
                        setFullName("");
                        setEmail("");
                        setDob("");
                        setGender("");
                        setInstitutionName("");
                        setResumeDocId("");
                        setResumeFileName("");
                        setProfilePhotoDocId("");
                        setPhotoPreview(null);
                        setErrorMessage(null);
                        maxStepReachedRef.current = 1;
                        lastCapturedSigRef.current = "";
                        startAppFiredRef.current = false;
                      }}
                      className="w-full px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-xs font-bold transition"
                    >
                      Submit Another
                    </button>
                  </div>
                </div>
              ) : (
                <PendulumApplicationForm
                  programValueInr={programValueInr}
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
          </main>

          {/* ULTRA-MINIMAL 1-LINE FOOTER */}
          <footer className="border-t border-zinc-900 bg-black py-1.5 px-4 text-center text-[10px] text-zinc-500 shrink-0">
            © {new Date().getFullYear()} Emperor Smart Solutions Pvt. Ltd. | 202, Shitiratna
            Complex, Law Garden, Ahmedabad |{" "}
            <a href="tel:+916359120081" className="hover:text-zinc-300 transition">
              +91 63591 20081
            </a>
          </footer>
        </div>
      )}
    </div>
  );
}
