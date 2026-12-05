"use client";

import React, { useEffect, useState } from "react";

interface StackItem {
  name: string;
  tag: string;
  accent: string;
  glow: string;
}

const STACKS: StackItem[] = [
  {
    name: "MERN",
    tag: "Full-Stack Web",
    accent: "#34D399",
    glow: "rgba(52, 211, 153, 0.35)",
  },
  {
    name: "Flutter",
    tag: "iOS & Android",
    accent: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.38)",
  },
  {
    name: "Next.js",
    tag: "Production React",
    accent: "#FFFFFF",
    glow: "rgba(255, 255, 255, 0.28)",
  },
  {
    name: "AI & ML",
    tag: "LLMs & Agents",
    accent: "#C084FC",
    glow: "rgba(192, 132, 252, 0.38)",
  },
  {
    name: "Python",
    tag: "AI & Automation",
    accent: "#FACC15",
    glow: "rgba(250, 204, 21, 0.32)",
  },
  {
    name: "NestJS",
    tag: "Enterprise APIs",
    accent: "#FB7185",
    glow: "rgba(251, 113, 133, 0.36)",
  },
  {
    name: "TypeScript",
    tag: "Type-Safe Apps",
    accent: "#60A5FA",
    glow: "rgba(96, 165, 250, 0.38)",
  },
  {
    name: "React",
    tag: "Modern UI",
    accent: "#22D3EE",
    glow: "rgba(34, 211, 238, 0.36)",
  },
  {
    name: "Node.js",
    tag: "Scalable Backend",
    accent: "#4ADE80",
    glow: "rgba(74, 222, 128, 0.34)",
  },
  {
    name: "PostgreSQL",
    tag: "Database Design",
    accent: "#818CF8",
    glow: "rgba(129, 140, 248, 0.36)",
  },
  {
    name: "Docker",
    tag: "Cloud DevOps",
    accent: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.35)",
  },
];

export function TechStackSpotlight() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % STACKS.length);
    }, 1900);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const total = STACKS.length;
  const active = STACKS[activeIdx];
  const prevIdx = (activeIdx - 1 + total) % total;
  const nextIdx = (activeIdx + 1) % total;
  const prevItem = STACKS[prevIdx];
  const nextItem = STACKS[nextIdx];

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative h-9 rounded-xl bg-zinc-950/95 border border-white/[0.08] overflow-hidden shrink-0 select-none flex items-center justify-between px-3"
    >
      {/* Dynamic Ambient Center Spotlight Glow matching Active Tech Accent */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-500"
        style={{
          background: `radial-gradient(150px circle at 50% 50%, ${active.glow}, transparent 72%)`,
          opacity: 0.45,
        }}
      />

      {/* Luminous Top & Bottom Center Highlight Hairline */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-[1px] pointer-events-none transition-colors duration-500"
        style={{
          background: `linear-gradient(90deg, transparent, ${active.accent}, transparent)`,
        }}
      />
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-[1px] pointer-events-none transition-colors duration-500 opacity-60"
        style={{
          background: `linear-gradient(90deg, transparent, ${active.accent}, transparent)`,
        }}
      />

      {/* Previous Tech Preview (Left — Clickable) */}
      <button
        type="button"
        onClick={() => setActiveIdx(prevIdx)}
        className="relative z-10 w-[21%] sm:w-[26%] text-left text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest text-zinc-500 hover:text-zinc-300 transition-all duration-300 truncate cursor-pointer opacity-60 hover:opacity-100 touch-manipulation"
        title={`View ${prevItem.name}`}
      >
        {prevItem.name}
      </button>

      {/* Active Center 3D Kinetic Flip Spotlight */}
      <button
        type="button"
        onClick={() => setActiveIdx(nextIdx)}
        className="relative z-10 flex-1 min-w-0 flex items-center justify-center overflow-hidden h-full cursor-pointer px-1 touch-manipulation"
        title="Click to cycle tech stack"
      >
        <div
          key={active.name}
          className="animate-stack-flip inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap min-w-0"
        >
          <span
            className="text-[11px] sm:text-[13px] font-black uppercase tracking-[0.1em] sm:tracking-[0.14em] transition-colors shrink-0"
            style={{
              color: active.accent,
              textShadow: `0 0 18px ${active.glow}`,
            }}
          >
            {active.name}
          </span>
          <span className="h-3 w-[1px] bg-white/15 shrink-0" />
          <span className="text-[9.5px] sm:text-[10px] font-semibold text-zinc-300 tracking-wide truncate">
            {active.tag}
          </span>
        </div>
      </button>

      {/* Next Tech Preview (Right — Clickable) */}
      <button
        type="button"
        onClick={() => setActiveIdx(nextIdx)}
        className="relative z-10 w-[21%] sm:w-[26%] text-right text-[9px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest text-zinc-500 hover:text-zinc-300 transition-all duration-300 truncate cursor-pointer opacity-60 hover:opacity-100 touch-manipulation"
        title={`View ${nextItem.name}`}
      >
        {nextItem.name}
      </button>
    </div>
  );
}
