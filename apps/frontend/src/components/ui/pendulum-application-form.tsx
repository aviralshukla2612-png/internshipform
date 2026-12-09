"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Gender } from "@recruitment/shared";
import { PremiumDatePicker } from "@/components/ui/premium-date-picker";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Code2,
  FileUp,
  Loader2,
  MapPin,
  Phone,
  Upload,
  User,
  Users,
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
    desc: "202, Shitiratna Complex, Law Garden, Ahmedabad",
  },
  {
    icon: Phone,
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    title: "Contact Detail",
    desc: "+91 63591 20081",
    href: "tel:+916359120081",
  },
];

const ProgramDetailsCorner = React.memo(function ProgramDetailsCorner({
  programValueInr,
}: {
  programValueInr: number;
}) {
  return (
    <aside className="relative z-10 lg:w-[295px] xl:w-[320px] shrink-0 border-t lg:border-t-0 lg:border-r border-white/[0.08] px-5 py-5 sm:px-8 sm:py-6 lg:pl-7 lg:pr-6 lg:pt-20 lg:pb-5 flex flex-col justify-center">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-2xl sm:text-[28px] font-extrabold text-white tracking-tight leading-none">
            ₹{programValueInr.toLocaleString("en-IN")}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[10px] font-bold tracking-wide">
            Apply Free (₹0)
          </span>
        </div>
        <p className="text-xs font-medium text-zinc-300">
          All-Inclusive (Post-Selection)
        </p>
        <p className="text-[11px] font-medium text-zinc-400/80">
          Installments Available
        </p>
      </div>

      <div className="h-px bg-white/[0.08] my-3.5" />

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
        {PROGRAM_HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.title} className="flex items-start gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${item.color}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-[13px] font-semibold text-white leading-tight">
                  {item.title}
                </div>
                {item.href ? (
                  <a
                    href={item.href}
                    className="inline-block text-[11px] font-medium text-zinc-300 hover:text-white leading-snug mt-0.5 transition"
                  >
                    {item.desc}
                  </a>
                ) : (
                  <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                    {item.desc}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
});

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
    subtitle: "Attach your Profile Photo (and optional Resume PDF) to submit your free application.",
    nextLabel: "Submit",
  },
];

const REST_ANGLE = 73; // Wide upper flank placement, 100% clear of left list & right form
const EDGE_ANGLE = 98;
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
  programValueInr?: number;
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
  programValueInr = 30000,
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
  const [isTransitioning, setIsTransitioning] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const revealLayerRef = useRef<HTMLDivElement>(null);
  const pendulumArmRef = useRef<HTMLDivElement>(null);
  const pendulumRodRef = useRef<HTMLDivElement>(null);
  const wipeRayRef = useRef<HTMLDivElement>(null);
  const pendulumBobRef = useRef<HTMLDivElement>(null);
  const pendulumBobLabelRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const animFrameRef = useRef<number | null>(null);
  const idleFrameRef = useRef<number | null>(null);
  const idleStartRef = useRef<number>(0);

  const activeStepRef = useRef(0);
  const chromeStepRef = useRef(0);
  const restSideRef = useRef<1 | -1>(1);
  const currentAngleRef = useRef<number>(REST_ANGLE);
  const isTransitioningRef = useRef(false);
  const wipeRayVisibleRef = useRef(false);

  // Cached stage geometry (updated only via ResizeObserver — zero getBoundingClientRect in rAF!)
  const geomRef = useRef({ W: 1120, H: 600, px: 560, py: 0, L: 260, R: 1900 });

  // Drag-to-wipe state
  const isDraggingRef = useRef(false);
  const dragDirRef = useRef<1 | -1>(-1);
  const dragTargetRef = useRef<number>(1);
  const pointerIdRef = useRef<number | null>(null);
  const dragRectRef = useRef<{ left: number; top: number; width: number } | null>(null);

  // Focus refs
  const whatsappInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const collegeInputRef = useRef<HTMLInputElement>(null);

  const syncGeometry = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const W = el.clientWidth || 960;
    const H = el.clientHeight || 520;
    const isNarrow = W < 540;
    const px = W * 0.5;
    const py = 0;
    const L = isNarrow ? Math.min(H * 0.22, W * 0.38) : Math.min(H * 0.46, W * 0.36);
    const R = Math.hypot(W, H) * 2.2;

    geomRef.current = { W, H, px, py, L, R };

    if (pendulumRodRef.current) {
      pendulumRodRef.current.style.height = `${L.toFixed(1)}px`;
    }
    if (pendulumBobRef.current) {
      pendulumBobRef.current.style.top = `${L.toFixed(1)}px`;
    }
    if (wipeRayRef.current) {
      wipeRayRef.current.style.height = `${R.toFixed(1)}px`;
    }
  }, []);

  // Direct DOM chrome sync — updates bob/rod/ray/progress with ZERO React re-renders mid-swing
  const applyChromeToDom = useCallback((idx: number) => {
    if (chromeStepRef.current === idx) return;
    chromeStepRef.current = idx;
    const cfg = STEPS[idx] || STEPS[0];
    if (pendulumRodRef.current) {
      pendulumRodRef.current.style.backgroundColor = cfg.lineColor;
    }
    if (wipeRayRef.current) {
      wipeRayRef.current.style.backgroundColor = cfg.lineColor;
    }
    if (pendulumBobLabelRef.current) {
      pendulumBobLabelRef.current.textContent = cfg.num;
      pendulumBobLabelRef.current.style.color = cfg.dotColor;
    }
    if (progressBarRef.current) {
      progressBarRef.current.style.width = `${((idx + 1) / STEPS.length) * 100}%`;
      progressBarRef.current.style.backgroundColor = cfg.accentText;
    }
  }, []);

  // Pure GPU-composited rotation update (zero layout reads, zero SVG repaints)
  const updatePendulumVisual = useCallback((angleDeg: number, showFullWipeRay: boolean) => {
    currentAngleRef.current = angleDeg;
    const rotTransform = `rotate3d(0, 0, 1, ${(-angleDeg).toFixed(2)}deg)`;

    if (pendulumArmRef.current) {
      pendulumArmRef.current.style.transform = rotTransform;
    }

    if (wipeRayRef.current) {
      if (showFullWipeRay) {
        wipeRayRef.current.style.transform = rotTransform;
        if (!wipeRayVisibleRef.current) {
          wipeRayVisibleRef.current = true;
          wipeRayRef.current.style.opacity = "1";
        }
      } else if (wipeRayVisibleRef.current) {
        wipeRayVisibleRef.current = false;
        wipeRayRef.current.style.opacity = "";
      }
    }
  }, []);

  // Lean 6-vertex diagonal wipe clip using cached geometry (zero DOM reads per frame)
  const updateWipeClip = useCallback((angleDeg: number, wipeDir: 1 | -1) => {
    const revealEl = revealLayerRef.current;
    if (!revealEl) return;

    const { px, py, R } = geomRef.current;
    const startA = wipeDir === -1 ? angleDeg : -EDGE_ANGLE;
    const endA = wipeDir === -1 ? EDGE_ANGLE : angleDeg;
    const span = endA - startA;
    const radFactor = Math.PI / 180;

    let poly = `${px.toFixed(1)}px ${py.toFixed(1)}px`;
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const aRad = (startA + (span * i) / steps) * radFactor;
      const x = px + R * Math.sin(aRad);
      const y = py + R * Math.cos(aRad);
      poly += `, ${x.toFixed(1)}px ${y.toFixed(1)}px`;
    }

    revealEl.style.clipPath = `polygon(${poly})`;
  }, []);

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

      syncGeometry();
      isTransitioningRef.current = true;
      setIsTransitioning(true);
      setIncomingStep(targetIdx);

      const fromSide = restSideRef.current;
      const toSide: 1 | -1 = fromSide === 1 ? -1 : 1;
      const wipeDir: 1 | -1 = fromSide === 1 ? -1 : 1;

      const startRestAngle = currentAngleRef.current;
      const edgeStart = fromSide * EDGE_ANGLE;
      const edgeEnd = toSide * EDGE_ANGLE;
      const finalRestAngle = toSide * REST_ANGLE;

      const windUpMs = 170;
      const sweepMs = 680;
      const settleMs = 360;
      let t0: number | null = null;

      let chromeSwitched = false;
      let committed = false;

      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

      const frame = (now: number) => {
        if (t0 === null) t0 = now;
        const elapsed = Math.max(0, now - t0);

        if (elapsed < windUpMs) {
          const p = easeInOutCubic(elapsed / windUpMs);
          const a = startRestAngle + (edgeStart - startRestAngle) * p;
          updatePendulumVisual(a, false);
          updateWipeClip(edgeStart, wipeDir);
          animFrameRef.current = requestAnimationFrame(frame);
        } else if (elapsed < windUpMs + sweepMs) {
          const rawP = (elapsed - windUpMs) / sweepMs;
          const p = easeInOutCubic(rawP);
          const a = edgeStart + (edgeEnd - edgeStart) * p;
          updatePendulumVisual(a, true);
          updateWipeClip(a, wipeDir);

          if (!chromeSwitched && rawP >= 0.48) {
            chromeSwitched = true;
            applyChromeToDom(targetIdx);
          }
          animFrameRef.current = requestAnimationFrame(frame);
        } else if (elapsed < windUpMs + sweepMs + settleMs) {
          if (!committed) {
            committed = true;
            activeStepRef.current = targetIdx;
            restSideRef.current = toSide;
            applyChromeToDom(targetIdx);
            setActiveStep(targetIdx);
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
          isTransitioningRef.current = false;
          setIsTransitioning(false);
          idleStartRef.current = performance.now();
          updatePendulumVisual(finalRestAngle, false);
          if (shouldFocus) focusStepInput(targetIdx);
        }
      };

      animFrameRef.current = requestAnimationFrame(frame);
    },
    [applyChromeToDom, focusStepInput, syncGeometry, updatePendulumVisual, updateWipeClip],
  );

  // Subtle GPU-composited idle sway + ResizeObserver geometry cache + tab visibility pause
  useEffect(() => {
    syncGeometry();
    idleStartRef.current = performance.now();
    updatePendulumVisual(restSideRef.current * REST_ANGLE, false);

    const idleLoop = (now: number) => {
      if (!document.hidden && !isTransitioningRef.current && !isDraggingRef.current) {
        const secs = (now - idleStartRef.current) / 1000;
        const sway = Math.sin(secs * 1.55) * 2.3;
        updatePendulumVisual(restSideRef.current * REST_ANGLE + sway, false);
      }
      idleFrameRef.current = requestAnimationFrame(idleLoop);
    };

    const startIdle = () => {
      if (idleFrameRef.current === null) {
        idleStartRef.current = performance.now();
        idleFrameRef.current = requestAnimationFrame(idleLoop);
      }
    };

    const stopIdle = () => {
      if (idleFrameRef.current !== null) {
        cancelAnimationFrame(idleFrameRef.current);
        idleFrameRef.current = null;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) stopIdle();
      else startIdle();
    };

    startIdle();
    document.addEventListener("visibilitychange", handleVisibility);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && stageRef.current) {
      observer = new ResizeObserver(() => {
        syncGeometry();
        updatePendulumVisual(currentAngleRef.current, isDraggingRef.current);
      });
      observer.observe(stageRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
      stopIdle();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [syncGeometry, updatePendulumVisual]);

  // Interactive drag-to-wipe on the pendulum bob
  const handleBobPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isTransitioningRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    isDraggingRef.current = true;

    syncGeometry();
    const rect = stageRef.current?.getBoundingClientRect();
    dragRectRef.current = rect
      ? { left: rect.left, top: rect.top, width: rect.width }
      : null;

    const cur = activeStepRef.current;
    const target = cur < STEPS.length - 1 ? cur + 1 : 0;
    dragTargetRef.current = target;
    dragDirRef.current = restSideRef.current === 1 ? -1 : 1;

    setIncomingStep(target);
    updateWipeClip(currentAngleRef.current, dragDirRef.current);
  };

  const handleBobPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || pointerIdRef.current !== e.pointerId) return;
    const rect = dragRectRef.current;
    if (!rect) return;
    const px = rect.left + rect.width * 0.5;
    const py = rect.top;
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
    applyChromeToDom(progress > 0.5 ? dragTargetRef.current : activeStepRef.current);
  };

  const handleBobPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || pointerIdRef.current !== e.pointerId) return;
    isDraggingRef.current = false;
    pointerIdRef.current = null;
    dragRectRef.current = null;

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

    const finishMs = 300;
    const settleMs = 300;
    let t0: number | null = null;
    let committed = false;

    const finishFrame = (now: number) => {
      if (t0 === null) t0 = now;
      const elapsed = Math.max(0, now - t0);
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
            applyChromeToDom(targetIdx);
            setActiveStep(targetIdx);
            setErrorMessage(null);
          } else {
            applyChromeToDom(activeStepRef.current);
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

  // Renders the slide content (used for both active interactive layer and incoming clipped reveal layer)
  const renderSlide = (stepIdx: number, isInteractive: boolean, withBackground: boolean) => {
    const cfg = STEPS[stepIdx];
    const waDigits = whatsappNumber.replace(/\D/g, "").length;

    return (
      <div
        className="w-full h-full flex flex-col-reverse lg:flex-row relative"
        style={withBackground ? { background: cfg.bgStyle } : undefined}
      >
        {/* Subtle giant watermark number */}
        {withBackground && (
          <div
            className="pointer-events-none select-none absolute right-6 bottom-12 font-display font-extrabold leading-none tracking-tighter opacity-[0.045] text-white"
            style={{ fontSize: "clamp(5.5rem, 12vw, 9.5rem)" }}
          >
            {cfg.num}
          </div>
        )}

        {/* LEFT SIDE CORNER INSIDE PENDULUM STAGE: MEMOIZED PROGRAM FEE & HIGHLIGHTS LIST */}
        <ProgramDetailsCorner programValueInr={programValueInr} />

        {/* RIGHT MAIN FORM AREA INSIDE THE SAME PENDULUM STAGE */}
        <div className="relative z-10 flex-1 min-w-0 min-h-[430px] sm:min-h-[460px] lg:min-h-0 flex flex-col justify-between px-5 sm:px-8 lg:px-10 xl:px-14 pt-14 sm:pt-16 pb-5 sm:pb-6">
          {/* CENTER HEROIC CONTENT AREA */}
          <div className="flex-1 flex flex-col justify-center max-w-2xl mx-auto w-full py-2">
          {/* Step Counter Eyebrow */}
          <div className="mb-1.5">
            <span
              className="text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ color: cfg.accentText }}
            >
              Step {cfg.num} of 0{STEPS.length}
            </span>
          </div>

          {/* Bold Heroic Display Headline */}
          <h2
            className="font-display font-extrabold uppercase tracking-tight leading-[0.95] text-white mb-2"
            style={{
              fontSize: "clamp(1.7rem, 3.4vw, 2.9rem)",
              letterSpacing: "-0.025em",
            }}
          >
            <span>{cfg.headline1} </span>
            <span style={{ color: cfg.accentText }}>{cfg.headline2}</span>
          </h2>

          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-xl mb-5">
            {cfg.subtitle}
          </p>

          {/* Inline Error Alert */}
          {isInteractive && errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/75 border border-red-500/45 flex items-start gap-2.5 text-red-200 text-xs">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="font-medium">{errorMessage}</span>
            </div>
          )}

          {/* STEP 0: WHATSAPP NUMBER */}
          {stepIdx === 0 && (
            <div className="space-y-2.5 max-w-xl">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                WhatsApp Number <span className="text-red-400">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-sm font-bold text-zinc-400 select-none">
                  +91
                </span>
                <input
                  ref={isInteractive ? whatsappInputRef : undefined}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  tabIndex={isInteractive ? 0 : -1}
                  placeholder="10-digit WhatsApp number"
                  value={whatsappNumber}
                  onChange={(e) => {
                    if (!isInteractive) return;
                    setErrorMessage(null);
                    setWhatsappNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                  }}
                  onKeyDown={isInteractive ? handleEnterKey : undefined}
                  className={`w-full pl-14 pr-20 py-3.5 sm:py-4 bg-zinc-950/90 border-2 rounded-2xl text-base sm:text-lg font-bold tracking-wider text-white placeholder:text-zinc-600 placeholder:font-normal placeholder:tracking-normal focus:outline-none transition ${
                    waDigits === 10
                      ? "border-emerald-500 ring-2 ring-emerald-500/20"
                      : "border-zinc-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  }`}
                />
                <span
                  className={`absolute right-3.5 text-xs font-bold px-2 py-0.5 rounded-md ${
                    waDigits === 10
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-zinc-900 text-zinc-500"
                  }`}
                >
                  {waDigits}/10
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Press{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px]">
                  Enter ↵
                </kbd>{" "}
                or drag the swinging badge to continue
              </p>
            </div>
          )}

          {/* STEP 1: FULL NAME */}
          {stepIdx === 1 && (
            <div className="space-y-2.5 max-w-xl">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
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
                className="w-full px-4 py-3.5 sm:py-4 bg-zinc-950/90 border-2 border-zinc-800 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 rounded-2xl text-base sm:text-lg font-bold text-white placeholder:text-zinc-600 placeholder:font-normal focus:outline-none transition"
              />
              <p className="text-[11px] text-zinc-500">
                Press{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px]">
                  Enter ↵
                </kbd>{" "}
                to swing to Email Address
              </p>
            </div>
          )}

          {/* STEP 2: EMAIL ADDRESS */}
          {stepIdx === 2 && (
            <div className="space-y-2.5 max-w-xl">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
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
                className="w-full px-4 py-3.5 sm:py-4 bg-zinc-950/90 border-2 border-zinc-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 rounded-2xl text-base sm:text-lg font-bold text-white placeholder:text-zinc-600 placeholder:font-normal focus:outline-none transition"
              />
              <p className="text-[11px] text-zinc-500">
                Press{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-[10px]">
                  Enter ↵
                </kbd>{" "}
                to swing to Personal Details
              </p>
            </div>
          )}

          {/* STEP 3: DATE OF BIRTH & GENDER (SIDE BY SIDE ON WIDE STAGE) */}
          {stepIdx === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Gender <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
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
                        className={`py-2.5 px-4 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer touch-manipulation ${
                          selected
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

          {/* STEP 4: EDUCATION (CLEAN 1-ROW WIDE GRID ON DESKTOP) */}
          {stepIdx === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Degree <span className="text-red-400">*</span>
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

              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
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

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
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
          )}

          {/* STEP 5: RESUME, PHOTO & DECLARATIONS (SIDE BY SIDE ON WIDE STAGE) */}
          {stepIdx === 5 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Resume PDF Upload */}
                <div
                  className={`p-3 border border-dashed rounded-xl flex items-center justify-between gap-2.5 transition ${
                    resumeDocId
                      ? "border-emerald-500/65 bg-emerald-950/25"
                      : "border-zinc-700/80 bg-zinc-950/80"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                      <FileUp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        Resume PDF <span className="text-zinc-500 font-normal">(Optional)</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {resumeDocId ? (
                          <span className="text-emerald-400 font-semibold">
                            ✓ {resumeFileName || "Uploaded"}
                          </span>
                        ) : (
                          "PDF only, Max 5 MB"
                        )}
                      </div>
                    </div>
                  </div>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-emerald-600 border border-zinc-700 hover:border-emerald-500 text-white rounded-lg text-xs font-semibold transition shrink-0">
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
                  className={`p-3 border border-dashed rounded-xl flex items-center justify-between gap-2.5 transition ${
                    profilePhotoDocId
                      ? "border-emerald-500/65 bg-emerald-950/25"
                      : "border-zinc-700/80 bg-zinc-950/80"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 overflow-hidden">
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
                      <div className="text-xs font-semibold text-white truncate">
                        Profile Photo <span className="text-red-400">*</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {profilePhotoDocId ? (
                          <span className="text-emerald-400 font-semibold">✓ Verified</span>
                        ) : (
                          "JPG / PNG, Max 5 MB"
                        )}
                      </div>
                    </div>
                  </div>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-emerald-600 border border-zinc-700 hover:border-emerald-500 text-white rounded-lg text-xs font-semibold transition shrink-0">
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
              </div>

              {/* Declarations */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 pt-0.5 text-[11px] text-zinc-400">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    tabIndex={isInteractive ? 0 : -1}
                    checked={accuracyConfirmed}
                    onChange={(e) => isInteractive && setAccuracyConfirmed(e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-500 rounded"
                  />
                  <span>I confirm all provided details are accurate.</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    tabIndex={isInteractive ? 0 : -1}
                    checked={whatsappConsent}
                    onChange={(e) => isInteractive && setWhatsappConsent(e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-500 rounded"
                  />
                  <span>Send interview updates on WhatsApp.</span>
                </label>
              </div>
            </div>
          )}
        </div>

          {/* BOTTOM NAVIGATION BAR */}
          <div className="max-w-2xl mx-auto w-full pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            {stepIdx > 0 ? (
              <button
                type="button"
                tabIndex={isInteractive ? 0 : -1}
                onClick={isInteractive ? handleBack : undefined}
                disabled={isTransitioning}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold transition cursor-pointer touch-manipulation disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span className="text-[11px] font-medium text-zinc-400">
                Free screening, takes ~2 mins
              </span>
            )}

            {stepIdx < STEPS.length - 1 ? (
              <button
                type="button"
                tabIndex={isInteractive ? 0 : -1}
                onClick={isInteractive ? handleNext : undefined}
                disabled={isTransitioning}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-lg transition cursor-pointer touch-manipulation disabled:opacity-60 ${cfg.btnClass}`}
              >
                <span>{cfg.nextLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                tabIndex={isInteractive ? 0 : -1}
                disabled={isSubmitting || isTransitioning}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs sm:text-sm shadow-lg shadow-emerald-500/30 transition cursor-pointer touch-manipulation disabled:opacity-60"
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
      </div>
    );
  };

  const activeCfg = STEPS[activeStep] || STEPS[0];
  const progressPercent = ((activeStep + 1) / STEPS.length) * 100;

  return (
    <form
      onSubmit={handleFinalSubmit}
      className="relative flex-1 w-full h-full flex flex-col"
    >
      <div
        ref={stageRef}
        className="relative flex-1 w-full h-full"
      >
        {/* CLIPPED VISUAL BACKDROP + WATERMARK */}
        <div
          className="absolute inset-0 rounded-2xl sm:rounded-3xl overflow-hidden pointer-events-none z-0"
          style={{ background: activeCfg.bgStyle, contain: "paint layout" }}
        >
          <div
            className="select-none absolute right-6 bottom-12 font-display font-extrabold leading-none tracking-tighter opacity-[0.045] text-white"
            style={{ fontSize: "clamp(5.5rem, 12vw, 9.5rem)" }}
          >
            {activeCfg.num}
          </div>
        </div>

        {/* LAYER A: CURRENT ACTIVE FORM STEP (NO OVERFLOW-HIDDEN SO CALENDAR POPOVER NEVER CLIPS) */}
        <div
          className={`relative z-10 w-full h-full ${
            isTransitioning ? "pointer-events-none select-none" : ""
          }`}
        >
          {renderSlide(activeStep, !isTransitioning, false)}
        </div>

        {/* LAYER B: INCOMING STEP REVEALED DIAGONALLY ALONG THE SWINGING PENDULUM RAY ACROSS EVERYTHING */}
        {incomingStep !== null && (
          <div className="absolute inset-0 rounded-2xl sm:rounded-3xl overflow-hidden z-20 pointer-events-none select-none">
            <div
              ref={revealLayerRef}
              style={{
                ...INITIAL_REVEAL_STYLE,
                willChange: "clip-path",
                transform: "translateZ(0)",
                contain: "layout paint style",
              }}
              className="w-full h-full"
            >
              {renderSlide(incomingStep, false, true)}
            </div>
          </div>
        )}

        {/* LAYER C: FULL-WIDTH PROGRESS HAIRLINE + GPU-COMPOSITED WIPE RAY */}
        <div
          className="absolute inset-0 rounded-2xl sm:rounded-3xl overflow-hidden pointer-events-none"
          style={{ zIndex: 25 }}
        >
          <div className="absolute top-0 inset-x-0 h-[2px] bg-white/5">
            <div
              ref={progressBarRef}
              className="h-full transition-[width,background-color] duration-300 ease-out"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: activeCfg.accentText,
              }}
            />
          </div>
          <div
            ref={wipeRayRef}
            className="absolute top-0 left-1/2 w-[1.5px] -ml-[0.75px] origin-top will-change-transform opacity-0"
            style={{
              backgroundColor: activeCfg.lineColor,
            }}
          />
        </div>

        {/* LAYER D: SINGLE GPU-COMPOSITED PENDULUM ARM (ROD + DRAGGABLE BOB, ZERO SVG REPAINT) */}
        <div
          ref={pendulumArmRef}
          className="absolute top-0 left-1/2 w-0 h-0 will-change-transform pointer-events-none"
          style={{ zIndex: 30 }}
        >
          <div
            ref={pendulumRodRef}
            className="absolute top-0 left-[-1px] w-[2px] rounded-full"
            style={{
              backgroundColor: activeCfg.lineColor,
            }}
          />
          <div
            ref={pendulumBobRef}
            onPointerDown={handleBobPointerDown}
            onPointerMove={handleBobPointerMove}
            onPointerUp={handleBobPointerUp}
            onPointerCancel={handleBobPointerUp}
            title="Drag left or right to swing between form fields!"
            className="pointer-events-auto absolute left-0 -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-zinc-950 border border-white/20 flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.75)] cursor-grab active:cursor-grabbing select-none touch-none hover:border-white/40 transition-colors"
          >
            <span
              ref={pendulumBobLabelRef}
              className="font-display font-bold text-xs sm:text-sm tracking-tight select-none"
              style={{ color: activeCfg.dotColor }}
            >
              {activeCfg.num}
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}
