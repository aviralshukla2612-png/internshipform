
"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { ArrowRight } from "lucide-react";

export type GlassState = "intact" | "cracking" | "shattering" | "broken";

interface GlassShatterOverlayProps {
  glassState: GlassState;
  onStateChange: (state: GlassState) => void;
}

interface Point {
  x: number;
  y: number;
}

interface Shard {
  x: number;
  y: number;
  pts: Point[];
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  gravity: number;
  delayMs: number;
  alpha: number;
  fillStyle: string;
}

interface CrackSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  startFrac: number;
  endFrac: number;
  width: number;
}

function buildGlassSnapshot(W: number, H: number, dpr: number): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(W * dpr));
  off.height = Math.max(1, Math.round(H * dpr));
  const c = off.getContext("2d");
  if (!c) return off;

  c.scale(dpr, dpr);

  // 1. Clean pure dark-black background (no grid/graph lines)
  const bgGrad = c.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#000000");
  bgGrad.addColorStop(0.5, "#050507");
  bgGrad.addColorStop(1, "#000000");
  c.fillStyle = bgGrad;
  c.fillRect(0, 0, W, H);

  // 2. Subtle center specular glass sheen
  const rad = c.createRadialGradient(
    W * 0.5,
    H * 0.48,
    12,
    W * 0.5,
    H * 0.48,
    Math.max(W, H) * 0.45,
  );
  rad.addColorStop(0, "rgba(255, 255, 255, 0.05)");
  rad.addColorStop(1, "rgba(0, 0, 0, 0)");
  c.fillStyle = rad;
  c.fillRect(0, 0, W, H);

  // 3. Soft diagonal glass light reflection
  const sheen = c.createLinearGradient(W * 0.15, 0, W * 0.65, H);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.47, "rgba(255,255,255,0.03)");
  sheen.addColorStop(0.53, "rgba(255,255,255,0.07)");
  sheen.addColorStop(0.68, "rgba(255,255,255,0)");
  c.fillStyle = sheen;
  c.fillRect(0, 0, W, H);

  return off;
}

function buildFractureMesh(
  W: number,
  H: number,
  ix: number,
  iy: number,
): { shards: Shard[]; crackLines: CrackSegment[] } {
  const maxR =
    Math.max(
      Math.hypot(ix, iy),
      Math.hypot(W - ix, iy),
      Math.hypot(ix, H - iy),
      Math.hypot(W - ix, H - iy),
    ) * 1.18;

  const numRays = 16;
  const angles: number[] = [];
  for (let i = 0; i < numRays; i++) {
    const base = (i / numRays) * Math.PI * 2;
    const jitter = (Math.random() - 0.5) * ((Math.PI * 2) / numRays) * 0.36;
    angles.push(base + jitter);
  }

  const ringFracs = [0, 0.09, 0.22, 0.41, 0.67, 1.06];
  const rings: Point[][] = ringFracs.map((rf, rIdx) => {
    if (rIdx === 0) return angles.map(() => ({ x: ix, y: iy }));
    return angles.map((a) => {
      const bandJitter = rIdx === ringFracs.length - 1 ? 1 : 0.86 + Math.random() * 0.28;
      const r = rf * maxR * bandJitter;
      return { x: ix + Math.cos(a) * r, y: iy + Math.sin(a) * r };
    });
  });

  const shards: Shard[] = [];
  const crackLines: CrackSegment[] = [];

  for (let i = 0; i < numRays; i++) {
    const nextI = (i + 1) % numRays;
    for (let r = 0; r < ringFracs.length - 1; r++) {
      const p1 = rings[r][i];
      const p2 = rings[r + 1][i];
      crackLines.push({
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        startFrac: ringFracs[r] * 0.72,
        endFrac: Math.min(1, ringFracs[r + 1] * 0.88),
        width: r === 0 ? 2.4 : r === 1 ? 1.8 : 1.15,
      });

      if (r > 0) {
        const q1 = rings[r][i];
        const q2 = rings[r][nextI];
        crackLines.push({
          x1: q1.x,
          y1: q1.y,
          x2: q2.x,
          y2: q2.y,
          startFrac: ringFracs[r] * 0.78,
          endFrac: Math.min(1, ringFracs[r] * 0.96),
          width: r === 1 ? 1.65 : 1.05,
        });
      }
    }
  }

  const createShard = (poly: Point[]): Shard => {
    let cx = 0;
    let cy = 0;
    for (const p of poly) {
      cx += p.x;
      cy += p.y;
    }
    cx /= poly.length;
    cy /= poly.length;

    const dist = Math.hypot(cx - ix, cy - iy);
    const normDist = Math.min(1, dist / (maxR * 0.85));
    const ang = Math.atan2(cy - iy, cx - ix);

    // Precomputed dark obsidian glass shade (eliminates expensive per-shard clip + full-screen drawImage)
    const centerDist = Math.hypot(cx - W * 0.5, cy - H * 0.48) / Math.max(W, H);
    const baseLum = Math.max(2, Math.min(18, Math.round(14 - centerDist * 14 + Math.random() * 5)));
    const fillStyle = `rgb(${baseLum}, ${baseLum + 1}, ${baseLum + 4})`;

    // Slow-motion cinematic shatter physics
    const speed = (80 + (1 - normDist) * 205) * (0.8 + Math.random() * 0.45);
    return {
      x: cx,
      y: cy,
      pts: poly.map((p) => ({ x: p.x - cx, y: p.y - cy })),
      vx: Math.cos(ang) * speed + (Math.random() - 0.5) * 60,
      vy: Math.sin(ang) * speed - (50 + (1 - normDist) * 90),
      rot: 0,
      vRot: (Math.random() - 0.5) * 3.8,
      tilt: Math.random() * Math.PI,
      vTilt: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2.4),
      gravity: 500 + Math.random() * 220,
      delayMs: normDist * 260 + Math.random() * 55,
      alpha: 1,
      fillStyle,
    };
  };

  for (let i = 0; i < numRays; i++) {
    const nextI = (i + 1) % numRays;
    shards.push(createShard([rings[0][i], rings[1][i], rings[1][nextI]]));
    for (let r = 1; r < ringFracs.length - 1; r++) {
      const a = rings[r][i];
      const b = rings[r + 1][i];
      const c = rings[r + 1][nextI];
      const d = rings[r][nextI];
      if (Math.random() < 0.55) {
        shards.push(createShard([a, b, c]));
        shards.push(createShard([a, c, d]));
      } else {
        shards.push(createShard([a, b, c, d]));
      }
    }
  }

  return { shards, crackLines };
}

export function GlassShatterOverlay({
  glassState,
  onStateChange,
}: GlassShatterOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoverGlowRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);
  const failsafeTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const stateRef = useRef<GlassState>(glassState);

  const [isShaking, setIsShaking] = useState(false);

  const clearTimers = useCallback(() => {
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    if (failsafeTimerRef.current !== null) {
      window.clearTimeout(failsafeTimerRef.current);
      failsafeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    stateRef.current = glassState;
    if (glassState === "intact") {
      clearTimers();
      if (hoverGlowRef.current) {
        hoverGlowRef.current.style.opacity = "0";
      }
      setIsShaking(false);
    }
  }, [glassState, clearTimers]);

  const handleBackdropPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    // Only show hover glow for real mouse pointers (prevents iOS Safari first-tap hover trap)
    if (e.pointerType !== "mouse") return;
    const el = hoverGlowRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${(e.clientX - 280).toFixed(0)}px, ${(e.clientY - 280).toFixed(0)}px, 0)`;
    el.style.opacity = "1";
  }, []);

  const handleBackdropPointerLeave = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (hoverGlowRef.current) {
      hoverGlowRef.current.style.opacity = "0";
    }
  }, []);

  const startShatter = useCallback(
    (rawIx: number, rawIy: number) => {
      if (stateRef.current !== "intact") return;
      const container = containerRef.current;
      const canvas = canvasRef.current;

      const finishBroken = () => {
        clearTimers();
        if (canvas) {
          const c2d = canvas.getContext("2d");
          c2d?.clearRect(0, 0, canvas.width, canvas.height);
        }
        stateRef.current = "broken";
        onStateChange("broken");
      };

      if (!container || !canvas) {
        finishBroken();
        return;
      }

      if (hoverGlowRef.current) {
        hoverGlowRef.current.style.opacity = "0";
      }
      stateRef.current = "cracking";
      onStateChange("cracking");

      // Failsafe: guarantee user can NEVER be stuck on the glass screen even if a mobile WebView stalls rAF
      const crackPhaseMs = 680;
      const shatterDurationMs = 3200;
      failsafeTimerRef.current = window.setTimeout(() => {
        if (stateRef.current !== "broken") {
          finishBroken();
        }
      }, crackPhaseMs + shatterDurationMs + 900);

      try {
        const W = Math.max(320, window.innerWidth || 390);
        const H = Math.max(480, window.innerHeight || 844);
        const ix = Number.isFinite(rawIx) && rawIx > 0 ? Math.min(W, rawIx) : W * 0.5;
        const iy = Number.isFinite(rawIy) && rawIy > 0 ? Math.min(H, rawIy) : H * 0.46;
        // Cap DPR at 1.5 during shatter for crisp 60fps mobile & Retina performance
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        canvas.style.width = `${W}px`;
        canvas.style.height = `${H}px`;

        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) {
          finishBroken();
          return;
        }

        const snapshot = buildGlassSnapshot(W, H, dpr);
        const { shards, crackLines } = buildFractureMesh(W, H, ix, iy);

        // Paint pure-black glass immediately to prevent any 1-frame flicker before rAF
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.drawImage(snapshot, 0, 0, W, H);

        setIsShaking(true);
        window.setTimeout(() => setIsShaking(false), 340);

        // Initialize timestamps lazily inside the first rAF callback!
        // W3C rAF passes the vsync frame-start timestamp which can be earlier than performance.now()
        // on slower mobile CPUs — using rAF's own clock prevents negative elapsed / negative ctx.arc() radius.
        let tStart: number | null = null;
        let prevTime: number | null = null;
        let shatterStarted = false;

        const frame = (now: number) => {
          try {
            if (tStart === null || prevTime === null) {
              tStart = now;
              prevTime = now;
            }
            const dt = Math.max(0, Math.min(0.035, (now - prevTime) / 1000));
            prevTime = now;
            const elapsed = Math.max(0, now - tStart);

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);

            if (elapsed < crackPhaseMs) {
              // Stage 1: Slow spiderweb fracture lines spreading from exact tap/click point
              const p = Math.min(1, Math.max(0, elapsed / crackPhaseMs));
              const easedP = Math.max(0, Math.min(1, 1 - Math.pow(1 - p, 2.2)));
              ctx.drawImage(snapshot, 0, 0, W, H);

              const ringR = Math.max(0.5, 14 + easedP * 220);
              ctx.beginPath();
              ctx.arc(ix, iy, ringR, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - p) * 0.65})`;
              ctx.lineWidth = Math.max(0.8, 3 * (1 - p));
              ctx.stroke();

              const flashR = Math.max(1, 145 * easedP + 25);
              const flashGrad = ctx.createRadialGradient(ix, iy, 0, ix, iy, flashR);
              flashGrad.addColorStop(0, `rgba(255, 255, 255, ${(1 - p * 0.45) * 0.92})`);
              flashGrad.addColorStop(0.45, `rgba(186, 230, 253, ${(1 - p * 0.65) * 0.35})`);
              flashGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
              ctx.fillStyle = flashGrad;
              ctx.fillRect(0, 0, W, H);

              ctx.lineCap = "round";
              // Batched shadow cracks pass (1 stroke call instead of ~150)
              ctx.beginPath();
              for (const seg of crackLines) {
                if (easedP <= seg.startFrac) continue;
                const segP = Math.min(
                  1,
                  (easedP - seg.startFrac) / Math.max(0.06, seg.endFrac - seg.startFrac),
                );
                ctx.moveTo(seg.x1 + 1, seg.y1 + 1);
                ctx.lineTo(
                  seg.x1 + (seg.x2 - seg.x1) * segP + 1,
                  seg.y1 + (seg.y2 - seg.y1) * segP + 1,
                );
              }
              ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
              ctx.lineWidth = 2.6;
              ctx.stroke();

              // Batched white luminous cracks pass
              ctx.beginPath();
              for (const seg of crackLines) {
                if (easedP <= seg.startFrac) continue;
                const segP = Math.min(
                  1,
                  (easedP - seg.startFrac) / Math.max(0.06, seg.endFrac - seg.startFrac),
                );
                ctx.moveTo(seg.x1, seg.y1);
                ctx.lineTo(seg.x1 + (seg.x2 - seg.x1) * segP, seg.y1 + (seg.y2 - seg.y1) * segP);
              }
              ctx.strokeStyle = "rgba(245, 250, 255, 0.95)";
              ctx.lineWidth = 1.5;
              ctx.stroke();

              animRef.current = requestAnimationFrame(frame);
            } else {
              // Stage 2: Fast 60fps 3D glass shards cascading away (zero per-shard clip/drawImage!)
              if (!shatterStarted) {
                shatterStarted = true;
                stateRef.current = "shattering";
                onStateChange("shattering");
              }

              const shatterElapsed = elapsed - crackPhaseMs;
              let anyVisible = false;
              ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
              ctx.lineWidth = 1.15;

              for (let idx = 0; idx < shards.length; idx++) {
                const s = shards[idx];
                if (shatterElapsed > s.delayMs) {
                  s.vy += s.gravity * dt;
                  s.x += s.vx * dt;
                  s.y += s.vy * dt;
                  s.rot += s.vRot * dt;
                  s.tilt += s.vTilt * dt;

                  const age = shatterElapsed - s.delayMs;
                  const fadeStart = 1750;
                  if (age > fadeStart) {
                    s.alpha = Math.max(0, 1 - (age - fadeStart) / 1150);
                  }
                }

                if (s.alpha <= 0.01 || s.y > H + 280) continue;
                anyVisible = true;

                const scaleY = 0.26 + 0.74 * Math.abs(Math.cos(s.tilt));
                const cosR = Math.cos(s.rot);
                const sinR = Math.sin(s.rot);

                // Direct affine matrix transform (avoids save/restore stack overhead per shard)
                ctx.setTransform(
                  dpr * cosR,
                  dpr * sinR,
                  -dpr * sinR * scaleY,
                  dpr * cosR * scaleY,
                  dpr * s.x,
                  dpr * s.y,
                );
                ctx.globalAlpha = s.alpha;

                ctx.beginPath();
                ctx.moveTo(s.pts[0].x, s.pts[0].y);
                for (let k = 1; k < s.pts.length; k++) {
                  ctx.lineTo(s.pts[k].x, s.pts[k].y);
                }
                ctx.closePath();

                ctx.fillStyle = s.fillStyle;
                ctx.fill();

                const glint = Math.pow(Math.max(0, Math.sin(s.tilt * 1.45)), 4) * 0.42;
                if (glint > 0.03) {
                  ctx.fillStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`;
                  ctx.fill();
                }

                ctx.stroke();
              }

              ctx.globalAlpha = 1;

              if (anyVisible && shatterElapsed < shatterDurationMs) {
                animRef.current = requestAnimationFrame(frame);
              } else {
                finishBroken();
              }
            }
          } catch {
            finishBroken();
          }
        };

        animRef.current = requestAnimationFrame(frame);
      } catch {
        finishBroken();
      }
    },
    [onStateChange, clearTimers],
  );

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    if (t) {
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent, useCenter = false) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      const t = e.changedTouches[0];
      if (!t) return;
      if (start) {
        const moved = Math.hypot(t.clientX - start.x, t.clientY - start.y);
        if (moved > 24) return; // Ignore scrolls/swipes, accept all real taps
      }
      e.preventDefault(); // Prevent duplicate synthetic mouse click after instant touch trigger
      if (useCenter) {
        startShatter(window.innerWidth * 0.5, window.innerHeight * 0.46);
      } else {
        startShatter(t.clientX, t.clientY);
      }
    },
    [startShatter],
  );

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  // Mark page hydrated & immediately replay any tap/click captured before React mounted
  useEffect(() => {
    const win = window as unknown as {
      __essHydrated?: boolean;
      __essPendingGlassTap?: { x: number; y: number; ts: number } | null;
    };
    win.__essHydrated = true;
    delete document.documentElement.dataset.glassPending;

    const pending = win.__essPendingGlassTap;
    if (pending && Date.now() - pending.ts < 30_000 && stateRef.current === "intact") {
      win.__essPendingGlassTap = null;
      startShatter(pending.x, pending.y);
    } else {
      win.__essPendingGlassTap = null;
    }
  }, [startShatter]);

  if (glassState === "broken") {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-glass-gate="true"
      className={`fixed inset-0 z-[100] w-screen h-[100svh] overflow-hidden ${
        glassState === "shattering" ? "pointer-events-none" : ""
      } ${isShaking ? "animate-impact-shake" : ""}`}
    >
      {/* LAYER 1 (z-0): INTACT PURE-BLACK INTERACTIVE GLASS BACKDROP (TAP / CLICK) */}
      {glassState === "intact" && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Break glass to open internship application"
          onClick={(e) => startShatter(e.clientX, e.clientY)}
          onTouchStart={handleTouchStart}
          onTouchEnd={(e) => handleTouchEnd(e, false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              startShatter(window.innerWidth * 0.5, window.innerHeight * 0.46);
            }
          }}
          onPointerMove={handleBackdropPointerMove}
          onPointerLeave={handleBackdropPointerLeave}
          className="absolute inset-0 z-0 select-none cursor-pointer touch-manipulation overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #000000 0%, #050507 50%, #000000 100%)",
          }}
        >
          {/* GPU-composited hover spotlight (zero React re-renders on mousemove) */}
          <div
            ref={hoverGlowRef}
            className="absolute top-0 left-0 w-[560px] h-[560px] pointer-events-none will-change-transform transition-opacity duration-200"
            style={{
              opacity: 0,
              background:
                "radial-gradient(280px circle at center, rgba(255,255,255,0.065), transparent 72%)",
            }}
          />

          {/* Soft diagonal glass reflection sweep */}
          <div
            className="animate-glare-sweep absolute inset-y-0 left-0 w-1/3 pointer-events-none will-change-transform"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,255,255,0.055), transparent)",
            }}
          />
        </div>
      )}

      {/* LAYER 2 (z-10): CRACKS & SLOW-MOTION 3D SHARDS CANVAS (BEHIND FOREGROUND TEXT) */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 z-10 w-full h-full pointer-events-none ${
          glassState === "cracking" || glassState === "shattering" ? "block" : "hidden"
        }`}
      />

      {/* LAYER 3 (z-20): FOREGROUND TEXT — ALWAYS IN FRONT OF GLASS & CRACKS */}
      <div
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center px-4 sm:px-6 text-center select-none pointer-events-none transition-all duration-500 ease-out ${
          glassState === "shattering" ? "opacity-0 scale-105" : "opacity-100 scale-100"
        }`}
      >
        <div className="relative w-full max-w-4xl mx-auto space-y-4 sm:space-y-5">
          <h1
            className="font-display font-extrabold uppercase tracking-tight leading-[0.95] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.92)]"
            style={{
              fontSize: "clamp(2.05rem, 9.6vw, 6.2rem)",
              letterSpacing: "-0.03em",
            }}
          >
            <span className="block">LOOKING FOR</span>
            <span
              className="block text-transparent bg-clip-text"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, #ffffff 0%, #e4e4e7 55%, #38bdf8 100%)",
              }}
            >
              INTERNSHIP?
            </span>
          </h1>

          <p className="text-xs sm:text-base text-zinc-300 max-w-xs sm:max-w-xl mx-auto font-medium leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
            Break through theory classes into real-world production engineering.
          </p>

          <div
            className={`pt-2 flex flex-col items-center gap-2.5 transition-all duration-300 ${
              glassState === "intact" ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
          >
            <button
              type="button"
              data-glass-cta="true"
              onTouchStart={(e) => {
                e.stopPropagation();
                handleTouchStart(e);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                handleTouchEnd(e, true);
              }}
              onClick={(e) => {
                e.stopPropagation();
                startShatter(window.innerWidth * 0.5, window.innerHeight * 0.46);
              }}
              className={`group inline-flex items-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 rounded-2xl bg-white text-black font-black text-xs sm:text-base shadow-[0_0_35px_rgba(255,255,255,0.2)] hover:scale-[1.03] active:scale-[0.98] touch-manipulation transition ${
                glassState === "intact"
                  ? "pointer-events-auto cursor-pointer"
                  : "pointer-events-none"
              }`}
            >
              <span className="sm:hidden">Tap Anywhere to Break Glass</span>
              <span className="hidden sm:inline">Click Anywhere to Break Glass</span>
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white group-hover:translate-x-0.5 transition shrink-0">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <p className="text-[11px] sm:text-xs text-zinc-500 font-medium">
              <span className="sm:hidden">Tap anywhere on the screen to break the glass</span>
              <span className="hidden sm:inline">Click anywhere on the screen to break the glass</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
