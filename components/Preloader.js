"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useData } from "../lib/store";

const TOTAL_DURATION_MS = 1950;
const COLUMN_COUNT = 5;

export default function Preloader({ onExitStart, onComplete }) {
  const data = useData();
  const fullName = data?.profile?.name || "Dava Setiawan";

  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(false);

  const callbacksRef = useRef({ onExitStart, onComplete });
  callbacksRef.current = { onExitStart, onComplete };
  const skippedRef = useRef(false);

  // Lock body scroll while preloader covers viewport
  useEffect(() => {
    if (done) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [done]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      setProgress(100);
      const t = setTimeout(() => {
        if (skippedRef.current) return;
        setExiting(true);
        callbacksRef.current.onExitStart?.();
        setTimeout(() => {
          setDone(true);
          callbacksRef.current.onComplete?.();
        }, 250);
      }, 250);
      return () => clearTimeout(t);
    }

    let rafId = 0;
    let exitTimer = 0;
    let finishTimer = 0;
    const start = performance.now();

    // Fast launch, smooth deceleration into 100
    const easeOutExpoQuart = (t) =>
      1 - Math.pow(1 - t, 3.2);

    const tick = (now) => {
      if (skippedRef.current) return;
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / TOTAL_DURATION_MS);
      const eased = easeOutExpoQuart(raw);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        exitTimer = window.setTimeout(() => {
          if (skippedRef.current) return;
          setExiting(true);
          callbacksRef.current.onExitStart?.();
          finishTimer = window.setTimeout(() => {
            setDone(true);
            callbacksRef.current.onComplete?.();
          }, 920);
        }, 240);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(exitTimer);
      clearTimeout(finishTimer);
    };
  }, []);

  const handleSkip = () => {
    if (exiting || done) return;
    skippedRef.current = true;
    setProgress(100);
    setExiting(true);
    callbacksRef.current.onExitStart?.();
    window.setTimeout(() => {
      setDone(true);
      callbacksRef.current.onComplete?.();
    }, 800);
  };

  if (done) return null;

  const formattedPct = String(progress).padStart(2, "0");

  return (
    <div
      aria-label="Memuat halaman"
      role="status"
      className={`fixed inset-0 z-[9999] select-none ${
        exiting ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* 5-Column Staggered Architectural Curtain */}
      <div className="absolute inset-0 flex overflow-hidden">
        {Array.from({ length: COLUMN_COUNT }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ y: "0%" }}
            animate={
              exiting
                ? {
                    y: "-102%",
                    transition: {
                      duration: 0.72,
                      delay: 0.1 + i * 0.048,
                      ease: [0.77, 0, 0.175, 1],
                    },
                  }
                : { y: "0%" }
            }
            className="relative -mr-px h-full flex-1 bg-[var(--background)]"
          >
            {/* Subtle vertical hairline inside columns */}
            {i > 0 && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-px bg-[var(--border)] opacity-35"
              />
            )}
            {/* Film grain texture matching main site */}
            <div aria-hidden="true" className="grain pointer-events-none absolute inset-0" />
          </motion.div>
        ))}
      </div>

      {/* Editorial Foreground Content */}
      <motion.div
        animate={
          exiting
            ? {
                opacity: 0,
                y: -18,
                transition: { duration: 0.28, ease: [0.4, 0, 1, 1] },
              }
            : { opacity: 1, y: 0 }
        }
        className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-7 sm:px-12 sm:py-10"
      >
        {/* Top Row: Minimal Index & Year */}
        <div className="flex items-center justify-between text-xs font-medium tracking-[0.22em] text-[var(--muted-foreground)] uppercase">
          <div className="overflow-hidden">
            <motion.span
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--highlight)]" />
              <span>Portfolio</span>
            </motion.span>
          </div>
          <div className="overflow-hidden">
            <motion.span
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="inline-block"
            >
              Ed. 2026
            </motion.span>
          </div>
        </div>

        {/* Centerpiece: Progressive Typography Fill Reveal */}
        <div className="my-auto flex flex-col items-start">
          <div className="overflow-hidden">
            <motion.p
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="mb-3 font-sans text-xs font-medium tracking-[0.26em] text-[var(--muted-foreground)] uppercase sm:text-sm"
            >
              Web Developer &amp; Creative Engineer
            </motion.p>
          </div>

          <div className="relative overflow-hidden py-1">
            <motion.div
              initial={{ y: "105%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.72, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              {/* Base ghost text */}
              <span
                aria-hidden="true"
                className="block font-display text-[11vw] leading-[0.95] font-semibold tracking-tight text-[var(--foreground)]/15 sm:text-7xl md:text-8xl lg:text-[7rem]"
              >
                {fullName}.
              </span>

              {/* Clipped solid fill synced with loading progress */}
              <span
                className="absolute inset-0 block overflow-hidden font-display text-[11vw] leading-[0.95] font-semibold tracking-tight text-[var(--foreground)] sm:text-7xl md:text-8xl lg:text-[7rem]"
                style={{
                  clipPath: `inset(0 ${100 - progress}% 0 0)`,
                  WebkitClipPath: `inset(0 ${100 - progress}% 0 0)`,
                }}
              >
                {fullName}
                <span className="text-[var(--highlight)]">.</span>
              </span>
            </motion.div>
          </div>

          {/* Razor-thin architectural progress rule */}
          <div className="mt-6 h-px w-full bg-[var(--border)]">
            <div
              className="h-full bg-[var(--highlight)]"
              style={{
                width: `${progress}%`,
                boxShadow: "0 0 12px var(--highlight)",
              }}
            />
          </div>
        </div>

        {/* Bottom Row: Skip Action + Oversized Kinetic Numeral Counter */}
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleSkip}
              className="w-fit text-xs font-medium tracking-[0.22em] text-[var(--muted-foreground)] uppercase underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--highlight)] hover:decoration-[var(--highlight)]"
            >
              Skip Intro →
            </button>
          </div>

          <div className="flex items-baseline gap-1 font-display leading-none tabular-nums">
            <span className="text-6xl font-medium tracking-tighter text-[var(--foreground)] sm:text-8xl md:text-9xl">
              {formattedPct}
            </span>
            <span className="text-xl font-medium text-[var(--highlight)] sm:text-3xl">
              %
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
