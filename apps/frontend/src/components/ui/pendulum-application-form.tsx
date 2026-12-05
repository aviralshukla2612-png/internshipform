"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Gender } from "@recruitment/shared";
import { PremiumDatePicker } from "@/components/ui/premium-date-picker";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileUp,
  Loader2,
  Upload,
  User,
} from "lucide-react";

interface StepConfig {
  id: string;
  num: string;
  label: string;
  dotColor: string;
  accentText: string;
  btnClass: string;
  lineColor: string;
  bgStyle: string;
  headline1: string;
  headline2: string;
  subtitle: string;
  nextLabel: string;
}

const STEPS: StepConfig[] = [
  {
    id: "whatsapp",
    num: "01",
    label: "Number",
    dotColor: "#3B82F6",
    accentText: "#60A5FA",
    btnClass: "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30",
    lineColor: "rgba(96, 165, 250, 0.72)",
    bgStyle:
      "radial-gradient(circle at 82% 18%, rgba(37, 99, 235, 0.25), transparent 56%), linear-gradient(155deg, #020614 0%, #050a18 55%, #000000 100%)",
    headline1: "WHATSAPP",
    headline2: "NUMBER.",
    subtitle: "Start with your 10-digit WhatsApp number for instant Application ID & interview updates.",
    nextLabel: "Next: Full Name",
  },
  {
    id: "name",
    num: "02",
    label: "Name",
    dotColor: "#22D3EE",
    accentText: "#22D3EE",
    btnClass: "bg-cyan-400 hover:bg-cyan-300 text-black shadow-cyan-400/25",
    lineColor: "rgba(34, 211, 238, 0.72)",
    bgStyle:
      "radial-gradient(circle at 18% 20%, rgba(34, 211, 238, 0.18), transparent 56%), linear-gradient(155deg, #020b12 0%, #041019 55%, #000000 100%)",
    headline1: "YOUR FULL",
    headline2: "NAME.",
    subtitle: "Enter your full name exactly as it should appear on your experience certificate.",
    nextLabel: "Next: Email",
  },
  {
    id: "email",
    num: "03",
    label: "Email",
    dotColor: "#818CF8",
    accentText: "#818CF8",
    btnClass: "bg-indigo-500 hover:bg-indigo-400 text-white shadow-indigo-500/30",
    lineColor: "rgba(129, 140, 248, 0.75)",
    bgStyle:
      "radial-gradient(circle at 82% 20%, rgba(99, 102, 241, 0.24), transparent 56%), linear-gradient(155deg, #050514 0%, #09081d 55%, #000000 100%)",
    headline1: "EMAIL",
    headline2: "ADDRESS.",
    subtitle: "Used for official screening invites, offer letters & credential verification.",
    nextLabel: "Next: Personal",
  },
  {
    id: "personal",
    num: "04",
    label: "Personal",
    dotColor: "#C084FC",
    accentText: "#C084FC",
    btnClass: "bg-purple-500 hover:bg-purple-400 text-white shadow-purple-500/30",
    lineColor: "rgba(192, 132, 252, 0.72)",
    bgStyle:
      "radial-gradient(circle at 20% 18%, rgba(168, 85, 247, 0.22), transparent 56%), linear-gradient(155deg, #0a0414 0%, #10061c 55%, #000000 100%)",
    headline1: "PERSONAL",
    headline2: "DETAILS.",
    subtitle: "Select your Date of Birth and Gender to complete your candidate profile.",
    nextLabel: "Next: Education",
  },
  {
    id: "education",
    num: "05",
    label: "Education",
    dotColor: "#38BDF8",
    accentText: "#38BDF8",
    btnClass: "bg-sky-500 hover:bg-sky-400 text-black shadow-sky-500/30",
    lineColor: "rgba(56, 189, 248, 0.75)",
    bgStyle:
      "radial-gradient(circle at 80% 18%, rgba(56, 189, 248, 0.21), transparent 56%), linear-gradient(155deg, #020c14 0%, #04111b 55%, #000000 100%)",
    headline1: "YOUR",
    headline2: "EDUCATION.",
    subtitle: "Tell us your degree, college or university name, and passing year.",
    nextLabel: "Next: Upload",
  },
  {
    id: "upload",
    num: "06",
    label: "Upload",
    dotColor: "#10B981",
    accentText: "#34D399",
    btnClass: "bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30",
    lineColor: "rgba(52, 211, 153, 0.75)",
    bgStyle:
      "radial-gradient(circle at 20% 18%, rgba(16, 185, 129, 0.22), transparent 56%), linear-gradient(155deg, #02100a 0%, #04160e 55%, #000000 100%)",
    headline1: "UPLOAD &",
    headline2: "SUBMIT.",
    subtitle: "Attach your Resume PDF & Profile Photo to submit your free application.",
    nextLabel: "Submit",
  },
];

const REST_ANGLE = 64; // degrees from vertical (places bob cleanly in upper left/right margin, clear of text & inputs)
const EDGE_ANGLE = 98; // degrees to exit cleanly beyond top-left/top-right panel corners
const INITIAL_REVEAL_STYLE: React.CSSProperties = {
  clipPath: "polygon(50% 0%, 50% 0%, 50% 0%)",
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.3;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export interface PendulumApplicationFormProps {
  whatsappNumber: string;
  setWhatsappNumber: (v: string) => void;
  fullName: string;
  setFullName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  dob: string;
  setDob: (v: string) => void;
  gender: Gender | "";
  setGender: (v: Gender) => void;
  degreeName: string;
  setDegreeName: (v: string) => void;
  institutionName: string;
  setInstitutionName: (v: string) => void;
  passingYear: number;
  setPassingYear: (v: number) => void;
  resumeDocId: string;
  resumeFileName: string;
  isUploadingResume: boolean;
  onResumeUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  profilePhotoDocId: string;
  photoPreview: string | null;
  isUploadingPhoto: boolean;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  accuracyConfirmed: boolean;
  setAccuracyConfirmed: (v: boolean) => void;
  whatsappConsent: boolean;
  setWhatsappConsent: (v: boolean) => void;
  isSubmitting: boolean;
  errorMessage: string | null;
  setErrorMessage: (v: string | null) => void;
  onSubmitForm: () => void;
  onStepAdvance?: (fromStep: number, toStep: number) => void;
}

export function PendulumApplicationForm({
  whatsappNumber,
  setWhatsappNumber,
  fullName,
  setFullName,
  email,
  setEmail,
  dob,
  setDob,
  gender,
  setGender,
  degreeName,
  setDegreeName,
  institutionName,
  setInstitutionName,
  passingYear,
  setPassingYear,
  resumeDocId,
  resumeFileName,
  isUploadingResume,
  onResumeUpload,
  profilePhotoDocId,
  photoPreview,
  isUploadingPhoto,
  onPhotoUpload,
  accuracyConfirmed,
  setAccuracyConfirmed,
  whatsappConsent,
  setWhatsappConsent,
  isSubmitting,
  errorMessage,
  setErrorMessage,
  onSubmitForm,
  onStepAdvance,
}: PendulumApplicationFormProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [incomingStep, setIncomingStep] = useState<number | null>(null);
  const [pillActiveStep, setPillActiveStep] = useState(0);
  const [chromeStep, setChromeStep] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const revealLayerRef = useRef<HTMLDivElement>(null);
  const pendulumLineRef = useRef<SVGLineElement>(null);
  const wipeRayLineRef = useRef<SVGLineElement>(null);
  const pendulumBobRef = useRef<HTMLDivElement>(null);
  const pillBarRef = useRef<HTMLDivElement>(null);
  const pillBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const animFrameRef = useRef<number | null>(null);
  const idleFrameRef = useRef<number | null>(null);
  const idleStartRef = useRef<number>(0);

  const activeStepRef = useRef(0);
  const restSideRef = useRef<1 | -1>(1); // +1 = resting right, -1 = resting left
  const currentAngleRef = useRef<number>(REST_ANGLE);
  const isTransitioningRef = useRef(false);

  // Drag-to-wipe state
  const isDraggingRef = useRef(false);
  const dragDirRef = useRef<1 | -1>(-1);
  const dragTargetRef = useRef<number>(1);
  const pointerIdRef = useRef<number | null>(null);

  // Focus refs for smooth keyboard flow after pendulum settles
  const whatsappInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const collegeInputRef = useRef<HTMLInputElement>(null);

  const getGeometry = useCallback(() => {
    const rect = stageRef.current?.getBoundingClientRect();
    const W = rect?.width || 620;
    const H = rect?.height || 500;
    const isNarrow = W < 480;
    const px = W * 0.5;
    // On narrow phones, anchor just below the top step pill bar so the bob never overlaps pills or step eyebrow text
    const py = isNarrow ? 22 : -6;
    const L = isNarrow ? Math.min(H * 0.26, W * 0.38) : Math.min(H * 0.36, W * 0.42);
    return { W, H, px, py, L };
  }, []);

  const updatePendulumVisual = useCallback(
    (angleDeg: number, showFullWipeRay: boolean) => {
      currentAngleRef.current = angleDeg;
      const { W, H, px, py, L } = getGeometry();
      const rad = (angleDeg * Math.PI) / 180;
      const bx = px + L * Math.sin(rad);
      const by = py + L * Math.cos(rad);

      if (pendulumLineRef.current) {
        pendulumLineRef.current.setAttribute("x1", px.toFixed(1));
        pendulumLineRef.current.setAttribute("y1", py.toFixed(1));
        pendulumLineRef.current.setAttribute("x2", bx.toFixed(1));
        pendulumLineRef.current.setAttribute("y2", by.toFixed(1));
      }

      if (wipeRayLineRef.current) {
        if (showFullWipeRay) {
          const R = Math.hypot(W, H) * 1.5;
          const rx = px + R * Math.sin(rad);
          const ry = py + R * Math.cos(rad);
          wipeRayLineRef.current.setAttribute("x1", px.toFixed(1));
          wipeRayLineRef.current.setAttribute("y1", py.toFixed(1));
          wipeRayLineRef.current.setAttribute("x2", rx.toFixed(1));
          wipeRayLineRef.current.setAttribute("y2", ry.toFixed(1));
          wipeRayLineRef.current.style.opacity = "1";
        } else {
          wipeRayLineRef.current.style.opacity = "0";
        }
      }

      if (pendulumBobRef.current) {
        const bobSize = pendulumBobRef.current.offsetWidth || 44;
        const half = bobSize / 2;
        pendulumBobRef.current.style.transform = `translate3d(${(bx - half).toFixed(1)}px, ${(by - half).toFixed(1)}px, 0) rotate(${(-angleDeg).toFixed(2)}deg)`;
      }
    },
    [getGeometry],
  );

  const updateWipeClip = useCallback(
    (angleDeg: number, wipeDir: 1 | -1) => {
      const revealEl = revealLayerRef.current;
      if (!revealEl) return;

      const { W, H, px, py } = getGeometry();
      const R = Math.hypot(W, H) * 2.5;
      const points: string[] = [`${px.toFixed(1)}px ${py.toFixed(1)}px`];
      const steps = 12;

      const startA = wipeDir === -1 ? angleDeg : -EDGE_ANGLE;
      const endA = wipeDir === -1 ? EDGE_ANGLE : angleDeg;

      for (let i = 0; i <= steps; i++) {
        const aDeg = startA + ((endA - startA) * i) / steps;
        const aRad = (aDeg * Math.PI) / 180;
        const x = px + R * Math.sin(aRad);
        const y = py + R * Math.cos(aRad);
        points.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
      }

      revealEl.style.clipPath = `polygon(${points.join(", ")})`;
    },
    [getGeometry],
  );

  const focusStepInput = useCallback((stepIdx: number) => {
    window.setTimeout(() => {
      if (stepIdx === 0) whatsappInputRef.current?.focus();
      else if (stepIdx === 1) nameInputRef.current?.focus();
      else if (stepIdx === 2) emailInputRef.current?.focus();
      else if (stepIdx === 4) collegeInputRef.current?.focus();
    }, 60);
  }, []);

  const swingToStep = useCallback(
    (targetIdx: number, shouldFocus = true) => {
      if (
        isTransitioningRef.current ||
        isDraggingRef.current ||
        targetIdx === activeStepRef.current ||
        targetIdx < 0 ||
        targetIdx >= STEPS.length
      ) {
        return;
      }

      isTransitioningRef.current = true;
      setIsTransitioning(true);
      setPillActiveStep(targetIdx);
      setIncomingStep(targetIdx);

      const fromSide = restSideRef.current;
      const toSide: 1 | -1 = fromSide === 1 ? -1 : 1;
      const wipeDir: 1 | -1 = fromSide === 1 ? -1 : 1;

      const startRestAngle = currentAngleRef.current;
      const edgeStart = fromSide * EDGE_ANGLE;
      const edgeEnd = toSide * EDGE_ANGLE;
      const finalRestAngle = toSide * REST_ANGLE;

      const windUpMs = 190;
      const sweepMs = 760;
      const settleMs = 420;
      const t0 = performance.now();

      let chromeSwitched = false;
      let committed = false;

      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

      const frame = (now: number) => {
        const elapsed = now - t0;

        if (elapsed < windUpMs) {
          // Stage 1: Smooth pendulum lift to top edge
          const p = easeInOutCubic(elapsed / windUpMs);
          const a = startRestAngle + (edgeStart - startRestAngle) * p;
          updatePendulumVisual(a, false);
          updateWipeClip(edgeStart, wipeDir);
          animFrameRef.current = requestAnimationFrame(frame);
        } else if (elapsed < windUpMs + sweepMs) {
          // Stage 2: Full pendulum curtain-wipe diagonally across the form!
          const rawP = (elapsed - windUpMs) / sweepMs;
          const p = easeInOutCubic(rawP);
          const a = edgeStart + (edgeEnd - edgeStart) * p;
          updatePendulumVisual(a, true);
          updateWipeClip(a, wipeDir);

          if (!chromeSwitched && rawP >= 0.48) {
            chromeSwitched = true;
            setChromeStep(targetIdx);
          }
          animFrameRef.current = requestAnimationFrame(frame);
        } else if (elapsed < windUpMs + sweepMs + settleMs) {
          // Stage 3: Commit new active step & settle pendulum smoothly on opposite side
          if (!committed) {
            committed = true;
            activeStepRef.current = targetIdx;
            restSideRef.current = toSide;
            setActiveStep(targetIdx);
            setChromeStep(targetIdx);
            setIncomingStep(null);
            if (revealLayerRef.current) {
              revealLayerRef.current.style.clipPath = "";
            }
          }
          const p = easeOutBack((elapsed - windUpMs - sweepMs) / settleMs);
          const a = edgeEnd + (finalRestAngle - edgeEnd) * p;
          updatePendulumVisual(a, false);
          animFrameRef.current = requestAnimationFrame(frame);
        } else {
          // Settled!
          isTransitioningRef.current = false;
          setIsTransitioning(false);
          idleStartRef.current = performance.now();
          updatePendulumVisual(finalRestAngle, false);
          if (shouldFocus) focusStepInput(targetIdx);
        }
      };

      animFrameRef.current = requestAnimationFrame(frame);
    },
    [focusStepInput, updatePendulumVisual, updateWipeClip],
  );

  // Keep active step pill centered horizontally on narrow mobile screens without vertically scrolling the page
  useEffect(() => {
    const container = pillBarRef.current;
    const btn = pillBtnRefs.current[pillActiveStep];
    if (!container || !btn) return;
    const targetLeft = btn.offsetLeft - container.clientWidth / 2 + btn.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [pillActiveStep]);

  // Subtle organic idle sway + resize sync
  useEffect(() => {
    idleStartRef.current = performance.now();
    updatePendulumVisual(restSideRef.current * REST_ANGLE, false);

    const idleLoop = (now: number) => {
      if (!isTransitioningRef.current && !isDraggingRef.current) {
        const secs = (now - idleStartRef.current) / 1000;
        const sway = Math.sin(secs * 1.55) * 2.3;
        updatePendulumVisual(restSideRef.current * REST_ANGLE + sway, false);
      }
      idleFrameRef.current = requestAnimationFrame(idleLoop);
    };

    idleFrameRef.current = requestAnimationFrame(idleLoop);

    const handleResize = () => {
      updatePendulumVisual(currentAngleRef.current, isDraggingRef.current);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (idleFrameRef.current) cancelAnimationFrame(idleFrameRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [updatePendulumVisual]);

  // Interactive drag-to-wipe on the pendulum bob
  const handleBobPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isTransitioningRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    isDraggingRef.current = true;

    const cur = activeStepRef.current;
    const target = cur < STEPS.length - 1 ? cur + 1 : 0;
    dragTargetRef.current = target;
    dragDirRef.current = restSideRef.current === 1 ? -1 : 1;

    setIncomingStep(target);
    updateWipeClip(currentAngleRef.current, dragDirRef.current);
  };

  const handleBobPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || pointerIdRef.current !== e.pointerId) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = rect.left + rect.width * 0.5;
    const py = rect.top + (rect.width < 480 ? 22 : -6);
    const dx = e.clientX - px;
    const dy = Math.max(20, e.clientY - py);
    let angle = (Math.atan2(dx, dy) * 180) / Math.PI;
    angle = Math.max(-EDGE_ANGLE, Math.min(EDGE_ANGLE, angle));

    updatePendulumVisual(angle, true);
    updateWipeClip(angle, dragDirRef.current);

    const progress =
      dragDirRef.current === -1
        ? (EDGE_ANGLE - angle) / (EDGE_ANGLE * 2)
        : (angle + EDGE_ANGLE) / (EDGE_ANGLE * 2);
    setChromeStep(progress > 0.5 ? dragTargetRef.current : activeStepRef.current);
    setPillActiveStep(progress > 0.5 ? dragTargetRef.current : activeStepRef.current);
  };

  const handleBobPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || pointerIdRef.current !== e.pointerId) return;
    isDraggingRef.current = false;
    pointerIdRef.current = null;

    const currentA = currentAngleRef.current;
    const wipeDir = dragDirRef.current;
    const targetIdx = dragTargetRef.current;
    const progress =
      wipeDir === -1
        ? (EDGE_ANGLE - currentA) / (EDGE_ANGLE * 2)
        : (currentA + EDGE_ANGLE) / (EDGE_ANGLE * 2);

    const shouldComplete = progress > 0.36;
    isTransitioningRef.current = true;
    setIsTransitioning(true);

    const toSide: 1 | -1 = shouldComplete
      ? restSideRef.current === 1
        ? -1
        : 1
      : restSideRef.current;
    const edgeGoal = shouldComplete ? toSide * EDGE_ANGLE : restSideRef.current * EDGE_ANGLE;
    const finalRestAngle = toSide * REST_ANGLE;

    const finishMs = 340;
    const settleMs = 340;
    const t0 = performance.now();
    let committed = false;

    const finishFrame = (now: number) => {
      const elapsed = now - t0;
      if (elapsed < finishMs) {
        const p = easeInOutCubic(elapsed / finishMs);
        const a = currentA + (edgeGoal - currentA) * p;
        updatePendulumVisual(a, true);
        updateWipeClip(a, wipeDir);
        animFrameRef.current = requestAnimationFrame(finishFrame);
      } else if (elapsed < finishMs + settleMs) {
        if (!committed) {
          committed = true;
          if (shouldComplete) {
            activeStepRef.current = targetIdx;
            restSideRef.current = toSide;
            setActiveStep(targetIdx);
            setChromeStep(targetIdx);
            setPillActiveStep(targetIdx);
            setErrorMessage(null);
          } else {
            setChromeStep(activeStepRef.current);
            setPillActiveStep(activeStepRef.current);
          }
          setIncomingStep(null);
          if (revealLayerRef.current) {
            revealLayerRef.current.style.clipPath = "";
          }
        }
        const p = easeOutBack((elapsed - finishMs) / settleMs);
        const a = edgeGoal + (finalRestAngle - edgeGoal) * p;
        updatePendulumVisual(a, false);
        animFrameRef.current = requestAnimationFrame(finishFrame);
      } else {
        isTransitioningRef.current = false;
        setIsTransitioning(false);
        idleStartRef.current = performance.now();
        updatePendulumVisual(finalRestAngle, false);
        if (shouldComplete) focusStepInput(targetIdx);
      }
    };

    animFrameRef.current = requestAnimationFrame(finishFrame);
  };

  // Per-step completion badges
  const isStepCompleted = (idx: number): boolean => {
    switch (idx) {
      case 0:
        return whatsappNumber.replace(/\D/g, "").length === 10;
      case 1:
        return fullName.trim().length >= 2;
      case 2:
        return email.trim().includes("@") && email.trim().includes(".");
      case 3:
        return Boolean(dob && gender);
      case 4:
        return Boolean(degreeName && institutionName.trim().length >= 2 && passingYear);
      case 5:
        return Boolean(resumeDocId && profilePhotoDocId && accuracyConfirmed);
      default:
        return false;
    }
  };

  // Step validation before moving forward
  const validateStep = (idx: number): string | null => {
    if (idx === 0) {
      if (whatsappNumber.replace(/\D/g, "").length !== 10) {
        return "Please enter a valid 10-digit WhatsApp number.";
      }
    } else if (idx === 1) {
      if (!fullName.trim()) {
        return "Please enter your Full Name to continue.";
      }
    } else if (idx === 2) {
      if (!email.trim() || !email.includes("@")) {
        return "Please enter a valid email address.";
      }
    } else if (idx === 3) {
      if (!dob) return "Please select your Date of Birth.";
      if (!gender) return "Please select your Gender to continue.";
    } else if (idx === 4) {
      if (!institutionName.trim()) {
        return "Please enter your College / University name.";
      }
    } else if (idx === 5) {
      if (!resumeDocId) return "Please upload your Resume / CV (PDF format).";
      if (!profilePhotoDocId) return "Please upload your Profile Photo (JPG, PNG, or WEBP).";
      if (!accuracyConfirmed) return "Please acknowledge the declaration to proceed.";
    }
    return null;
  };

  const handleNext = () => {
    if (isTransitioningRef.current) return;
    const err = validateStep(activeStep);
    if (err) {
      setErrorMessage(err);
      return;
    }
    setErrorMessage(null);
    if (activeStep < STEPS.length - 1) {
      const nextStep = activeStep + 1;
      onStepAdvance?.(activeStep, nextStep);
      swingToStep(nextStep);
    }
  };

  const handleBack = () => {
    if (isTransitioningRef.current || activeStep === 0) return;
    setErrorMessage(null);
    swingToStep(activeStep - 1);
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isTransitioningRef.current) return;

    // Validate all steps in sequence — if an earlier step was skipped via top pills, swing straight to it!
    for (let i = 0; i < STEPS.length; i++) {
      const err = validateStep(i);
      if (err) {
        setErrorMessage(err);
        if (i !== activeStep) {
          swingToStep(i);
        }
        return;
      }
    }

    setErrorMessage(null);
    onSubmitForm();
  };

  const handleEnterKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleNext();
    }
  };

  // Renders any step slide cleanly (used for both active base layer and clipped incoming reveal layer)
  const renderSlide = (stepIdx: number, isInteractive: boolean) => {
    const cfg = STEPS[stepIdx];
    const waDigits = whatsappNumber.replace(/\D/g, "").length;

    return (
      <div
        className="w-full h-full flex flex-col justify-between px-4 sm:px-7 pt-16 sm:pt-12 pb-4 sm:pb-3.5"
        style={{ background: cfg.bgStyle }}
      >
        {/* Subtle giant watermark number */}
        <div
          className="pointer-events-none select-none absolute right-5 bottom-10 font-black leading-none tracking-tighter opacity-[0.045] text-white"
          style={{ fontSize: "clamp(4.8rem, 10vw, 7.5rem)" }}
        >
          {cfg.num}
        </div>

        {/* CENTER CONTENT AREA */}
        <div
          className={`relative z-10 flex-1 flex flex-col max-w-lg mx-auto w-full ${stepIdx === 3 ? "justify-start pt-1 pb-1" : "justify-center py-1"
            }`}
        >
          {/* Step Counter Eyebrow */}
          <div className="mb-1">
            <span
              className="text-[10px] font-black uppercase tracking-[0.22em]"
              style={{ color: cfg.accentText }}
            >
              Step {cfg.num} of 0{STEPS.length}
            </span>
          </div>

          {/* Bold Improve.Skills-Inspired Display Headline */}
          <h2
            className="font-black uppercase tracking-tight leading-[0.94] text-white mb-1"
            style={{
              fontSize: "clamp(1.45rem, 2.8vw, 2.15rem)",
              letterSpacing: "-0.035em",
            }}
          >
            <span className="block">{cfg.headline1}</span>
            <span className="block" style={{ color: cfg.accentText }}>
              {cfg.headline2}
            </span>
          </h2>

          <p
            className={`text-[11px] sm:text-xs text-zinc-400 leading-snug max-w-md ${stepIdx === 3 || stepIdx === 5 ? "mb-2.5" : "mb-3.5"
              }`}
          >
            {cfg.subtitle}
          </p>

          {/* Inline Error Alert (only on interactive layer) */}
          {isInteractive && errorMessage && (
            <div className="mb-3 p-2.5 rounded-xl bg-red-950/70 border border-red-500/45 flex items-start gap-2 text-red-200 text-xs">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {/* STEP-SPECIFIC FIELDS */}
          {stepIdx === 0 && (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                WhatsApp Number <span className="text-red-400">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-sm font-extrabold text-zinc-400 select-none">
                  +91
                </span>
                <input
                  ref={isInteractive ? whatsappInputRef : undefined}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  tabIndex={isInteractive ? 0 : -1}
                  placeholder="Enter 10-digit WhatsApp number"
                  value={whatsappNumber}
                  onChange={(e) => {
                    if (!isInteractive) return;
                    setErrorMessage(null);
                    setWhatsappNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                  }}
                  onKeyDown={isInteractive ? handleEnterKey : undefined}
                  className={`w-full pl-14 pr-20 py-3.5 bg-zinc-950/90 border-2 rounded-2xl text-base sm:text-lg font-bold tracking-wider text-white placeholder:text-zinc-600 placeholder:font-normal placeholder:tracking-normal focus:outline-none transition ${waDigits === 10
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-zinc-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    }`}
                />
                <span
                  className={`absolute right-3.5 text-xs font-bold px-2 py-0.5 rounded-md ${waDigits === 10
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-zinc-900 text-zinc-500"
                    }`}
                >
                  {waDigits}/10
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px]">Enter ↵</kbd> or drag the swinging badge to swing to Full Name
              </p>
            </div>
          )}

          {stepIdx === 1 && (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                ref={isInteractive ? nameInputRef : undefined}
                type="text"
                tabIndex={isInteractive ? 0 : -1}
                placeholder="e.g. Rahul Sharma"
                value={fullName}
                onChange={(e) => {
                  if (!isInteractive) return;
                  setErrorMessage(null);
                  setFullName(e.target.value);
                }}
                onKeyDown={isInteractive ? handleEnterKey : undefined}
                className="w-full px-4 py-3.5 bg-zinc-950/90 border-2 border-zinc-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-2xl text-base sm:text-lg font-bold text-white placeholder:text-zinc-600 placeholder:font-normal focus:outline-none transition"
              />
              <p className="text-[11px] text-zinc-500">
                Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px]">Enter ↵</kbd> to swing to Email Address
              </p>
            </div>
          )}

          {stepIdx === 2 && (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Email Address <span className="text-red-400">*</span>
              </label>
              <input
                ref={isInteractive ? emailInputRef : undefined}
                type="email"
                tabIndex={isInteractive ? 0 : -1}
                placeholder="e.g. rahul@example.com"
                value={email}
                onChange={(e) => {
                  if (!isInteractive) return;
                  setErrorMessage(null);
                  setEmail(e.target.value);
                }}
                onKeyDown={isInteractive ? handleEnterKey : undefined}
                className="w-full px-4 py-3.5 bg-zinc-950/90 border-2 border-zinc-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 rounded-2xl text-base sm:text-lg font-bold text-white placeholder:text-zinc-600 placeholder:font-normal focus:outline-none transition"
              />
              <p className="text-[11px] text-zinc-500">
                Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px]">Enter ↵</kbd> to swing to Personal Details
              </p>
            </div>
          )}

          {stepIdx === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Date of Birth <span className="text-red-400">*</span>
                </label>
                {isInteractive ? (
                  <PremiumDatePicker
                    value={dob}
                    onChange={(d) => {
                      setErrorMessage(null);
                      setDob(d);
                    }}
                    placeholder="Select Date of Birth"
                    minYear={1975}
                    maxYear={new Date().getFullYear() - 14}
                    theme="dark"
                  />
                ) : (
                  <div className="w-full px-3.5 py-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-400">
                    {dob || "Select Date of Birth"}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Gender <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: Gender.MALE, label: "Male" },
                    { value: Gender.FEMALE, label: "Female" },
                  ].map((opt) => {
                    const selected = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        tabIndex={isInteractive ? 0 : -1}
                        onClick={() => {
                          if (!isInteractive) return;
                          setErrorMessage(null);
                          setGender(opt.value);
                        }}
                        className={`py-3 px-4 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${selected
                          ? "border-purple-400 bg-purple-500/15 text-white shadow-[0_0_20px_rgba(168,85,247,0.22)]"
                          : "border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                          }`}
                      >
                        {selected && <Check className="w-4 h-4 text-purple-400" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {stepIdx === 4 && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Degree / Qualification <span className="text-red-400">*</span>
                </label>
                <select
                  tabIndex={isInteractive ? 0 : -1}
                  value={degreeName}
                  onChange={(e) => isInteractive && setDegreeName(e.target.value)}
                  className="w-full px-3.5 py-3 bg-zinc-950/90 border-2 border-zinc-800 focus:border-sky-400 rounded-xl text-base sm:text-sm font-semibold text-white outline-none transition"
                >
                  <option value="B.Tech / B.E (Computer Science & Engineering)">
                    B.Tech / B.E (CSE / IT)
                  </option>
                  <option value="B.Tech / B.E (Other Branch)">B.Tech / B.E (Other)</option>
                  <option value="BCA (Bachelor of Computer Applications)">BCA</option>
                  <option value="MCA (Master of Computer Applications)">MCA</option>
                  <option value="B.Sc (Computer Science / IT)">B.Sc (CS / IT)</option>
                  <option value="Diploma in Engineering">Diploma</option>
                  <option value="Other Graduate / Post-Graduate Degree">Other Degree</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    College / University <span className="text-red-400">*</span>
                  </label>
                  <input
                    ref={isInteractive ? collegeInputRef : undefined}
                    type="text"
                    tabIndex={isInteractive ? 0 : -1}
                    placeholder="e.g. GTU / College Name"
                    value={institutionName}
                    onChange={(e) => {
                      if (!isInteractive) return;
                      setErrorMessage(null);
                      setInstitutionName(e.target.value);
                    }}
                    onKeyDown={isInteractive ? handleEnterKey : undefined}
                    className="w-full px-3.5 py-3 bg-zinc-950/90 border-2 border-zinc-800 focus:border-sky-400 rounded-xl text-base sm:text-sm font-semibold text-white placeholder:text-zinc-600 placeholder:font-normal outline-none transition"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Passing Year <span className="text-red-400">*</span>
                  </label>
                  <select
                    tabIndex={isInteractive ? 0 : -1}
                    value={passingYear}
                    onChange={(e) => isInteractive && setPassingYear(Number(e.target.value))}
                    className="w-full px-3.5 py-3 bg-zinc-950/90 border-2 border-zinc-800 focus:border-sky-400 rounded-xl text-base sm:text-sm font-semibold text-white outline-none transition"
                  >
                    {[2028, 2027, 2026, 2025, 2024, 2023, 2022, 2021].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {stepIdx === 5 && (
            <div className="space-y-2.5">
              {/* Resume PDF Upload */}
              <div
                className={`p-2.5 border border-dashed rounded-xl flex items-center justify-between gap-3 transition ${resumeDocId
                  ? "border-emerald-500/65 bg-emerald-950/25"
                  : "border-zinc-700/80 bg-zinc-950/80"
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                    <FileUp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      Resume PDF <span className="text-red-400">*</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {resumeDocId ? (
                        <span className="text-emerald-400 font-semibold">
                          ✓ {resumeFileName || "Uploaded"}
                        </span>
                      ) : (
                        "PDF only • Max 5 MB"
                      )}
                    </div>
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-emerald-600 border border-zinc-700 hover:border-emerald-500 text-white rounded-lg text-xs font-bold transition shrink-0">
                  {isUploadingResume ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{resumeDocId ? "Change" : "Upload"}</span>
                  {isInteractive && (
                    <input
                      type="file"
                      accept="application/pdf"
                      disabled={isUploadingResume}
                      onChange={onResumeUpload}
                      className="sr-only"
                    />
                  )}
                </label>
              </div>

              {/* Profile Photo Upload */}
              <div
                className={`p-2.5 border border-dashed rounded-xl flex items-center justify-between gap-3 transition ${profilePhotoDocId
                  ? "border-emerald-500/65 bg-emerald-950/25"
                  : "border-zinc-700/80 bg-zinc-950/80"
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 overflow-hidden">
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      Profile Photo <span className="text-red-400">*</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {profilePhotoDocId ? (
                        <span className="text-emerald-400 font-semibold">✓ Verified</span>
                      ) : (
                        "JPG / PNG / WEBP • Max 5 MB"
                      )}
                    </div>
                  </div>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-emerald-600 border border-zinc-700 hover:border-emerald-500 text-white rounded-lg text-xs font-bold transition shrink-0">
                  {isUploadingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{photoPreview ? "Change" : "Upload"}</span>
                  {isInteractive && (
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={isUploadingPhoto}
                      onChange={onPhotoUpload}
                      className="sr-only"
                    />
                  )}
                </label>
              </div>

              {/* Declarations */}
              <div className="space-y-1 pt-0.5 text-[11px] text-zinc-400">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    tabIndex={isInteractive ? 0 : -1}
                    checked={accuracyConfirmed}
                    onChange={(e) => isInteractive && setAccuracyConfirmed(e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-500 rounded"
                  />
                  <span>I confirm all provided details and documents are accurate.</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    tabIndex={isInteractive ? 0 : -1}
                    checked={whatsappConsent}
                    onChange={(e) => isInteractive && setWhatsappConsent(e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-500 rounded"
                  />
                  <span>Send me interview schedule &amp; status updates on WhatsApp.</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM NAVIGATION BAR */}
        <div className="relative z-10 max-w-lg mx-auto w-full pt-2.5 border-t border-white/10 flex items-center justify-between gap-3">
          {stepIdx > 0 ? (
            <button
              type="button"
              tabIndex={isInteractive ? 0 : -1}
              onClick={isInteractive ? handleBack : undefined}
              disabled={isTransitioning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-zinc-500">
              Free screening • ~2 mins
            </span>
          )}

          {stepIdx < STEPS.length - 1 ? (
            <button
              type="button"
              tabIndex={isInteractive ? 0 : -1}
              onClick={isInteractive ? handleNext : undefined}
              disabled={isTransitioning}
              className={`inline-flex items-center gap-2 px-4 py-2.5 sm:py-2 rounded-xl font-extrabold text-xs sm:text-sm shadow-lg transition cursor-pointer touch-manipulation disabled:opacity-60 ${cfg.btnClass}`}
            >
              <span>{cfg.nextLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              tabIndex={isInteractive ? 0 : -1}
              disabled={isSubmitting || isTransitioning}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/30 transition cursor-pointer touch-manipulation disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" /> Submit Application (Free)
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  const activeChrome = STEPS[chromeStep] || STEPS[0];

  return (
    <form
      onSubmit={handleFinalSubmit}
      className="relative w-full h-full min-h-[510px] sm:min-h-[520px] lg:min-h-0 overflow-hidden bg-black"
    >
      <div ref={stageRef} className="relative w-full h-full min-h-[510px] sm:min-h-[520px] lg:min-h-0">
        {/* TOP FLOATING STEP PILL SWITCHER (AUTO-CENTERED ON MOBILE, NO SCROLLBAR) */}
        <div className="absolute top-2 left-0 right-0 z-30 px-2.5 sm:px-5 flex justify-center pointer-events-none">
          <div
            ref={pillBarRef}
            className="pointer-events-auto no-scrollbar inline-flex items-center gap-0.5 sm:gap-1 bg-black/85 backdrop-blur-md border border-white/12 rounded-full px-1.5 sm:px-2 py-1 sm:py-1.5 shadow-2xl max-w-full overflow-x-auto"
          >
            {STEPS.map((s, idx) => {
              const isCurrent = idx === pillActiveStep;
              const isDone = isStepCompleted(idx);
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    pillBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (idx === activeStep || isTransitioningRef.current) return;
                    setErrorMessage(null);
                    swingToStep(idx);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold transition-all duration-200 cursor-pointer touch-manipulation shrink-0 ${isCurrent
                    ? "bg-white text-black shadow-sm"
                    : "text-zinc-400 hover:text-white"
                    }`}
                >
                  <span>{s.label}</span>
                  {isDone && !isCurrent && (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* LAYER A: CURRENT ACTIVE FORM STEP */}
        <div
          className={`absolute inset-0 z-10 ${isTransitioning ? "pointer-events-none select-none" : ""
            }`}
        >
          {renderSlide(activeStep, !isTransitioning)}
        </div>

        {/* LAYER B: INCOMING STEP REVEALED DIAGONALLY ALONG THE SWINGING PENDULUM RAY */}
        {incomingStep !== null && (
          <div
            ref={revealLayerRef}
            style={INITIAL_REVEAL_STYLE}
            className="absolute inset-0 z-20 pointer-events-none select-none"
          >
            {renderSlide(incomingStep, false)}
          </div>
        )}

        {/* LAYER C: PENDULUM STRING + FULL WIPE DIVIDER RAY SVG */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-25"
          style={{ zIndex: 25 }}
        >
          {/* Full diagonal ray visible during sweep/drag so the curtain cut edge is razor sharp */}
          <line
            ref={wipeRayLineRef}
            x1="50%"
            y1="0"
            x2="50%"
            y2="100%"
            stroke={activeChrome.lineColor}
            strokeWidth="1.5"
            style={{ opacity: 0 }}
          />
          {/* Taut pendulum string from top-center pivot to bob */}
          <line
            ref={pendulumLineRef}
            x1="50%"
            y1="0"
            x2="75%"
            y2="40%"
            stroke={activeChrome.lineColor}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>

        {/* LAYER D: INTERACTIVE SWINGING PENDULUM BOB (DRAGGABLE!) */}
        <div
          ref={pendulumBobRef}
          onPointerDown={handleBobPointerDown}
          onPointerMove={handleBobPointerMove}
          onPointerUp={handleBobPointerUp}
          onPointerCancel={handleBobPointerUp}
          title="Drag left or right to swing between form fields!"
          className="absolute top-0 left-0 z-30 w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-zinc-950 border border-white/20 flex items-center justify-center shadow-[0_14px_30px_rgba(0,0,0,0.8)] cursor-grab active:cursor-grabbing select-none touch-none will-change-transform hover:border-white/40 transition-colors"
        >
          <span
            className="font-black text-xs tracking-tighter select-none"
            style={{ color: activeChrome.dotColor }}
          >
            {activeChrome.num}
          </span>
        </div>
      </div>
    </form>
  );
}
