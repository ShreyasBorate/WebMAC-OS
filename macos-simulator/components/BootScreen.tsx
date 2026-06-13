"use client";
import React, { useEffect, useRef, useState } from "react";
import { playStartupSound } from "../utils/audio";

type BootScreenProps = {
  onComplete: () => void;
};

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"boot" | "fade">("boot");

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  // ─────────────────────────────────────────────
  // High-precision animation loop (RAF instead of setInterval)
  // ─────────────────────────────────────────────
  useEffect(() => {
    const DURATION = 2600; // slightly irregular → feels real
    const MIN_PROGRESS = 3; // avoids dead start

    const ease = (t: number) => {
      // Custom macOS-like acceleration curve
      return 1 - Math.pow(1 - t, 2.2);
    };

    const loop = (time: number) => {
      if (!startTimeRef.current) startTimeRef.current = time;

      const elapsed = time - startTimeRef.current;
      const t = Math.min(elapsed / DURATION, 1);

      const eased = ease(t);
      const value = MIN_PROGRESS + eased * (100 - MIN_PROGRESS);

      setProgress(value);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(loop);
      } else {
        // Transition to fade phase
        setPhase("fade");

        // Sync sound slightly AFTER visual completion (feels more real)
        setTimeout(() => {
          playStartupSound();
        }, 120);

        // Complete after fade
        setTimeout(() => {
          onComplete();
        }, 700);
      }
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [onComplete]);

  // ─────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────

  return (
    <div
      className={`
        fixed inset-0 z-[100]
        flex flex-col items-center justify-center
        bg-black
        transition-opacity duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]
        will-change-opacity
        ${phase === "fade" ? "opacity-0 pointer-events-none" : "opacity-100"}
      `}
    >
      {/* Apple Logo */}
      <div className="mb-20 w-24 h-24 text-white opacity-90">
        <svg
          viewBox="0 0 384 512"
          fill="currentColor"
          className="w-full h-full"
        >
          <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
        </svg>
      </div>

      {/* Progress Track */}
      <div className="relative w-52 h-[3px] rounded-full overflow-hidden bg-white/10 backdrop-blur-sm">
        
        {/* Subtle glow layer */}
        <div className="absolute inset-0 bg-white/5" />

        {/* Progress Fill */}
        <div
          className="
            h-full rounded-full
            bg-white
            will-change-[width]
            transition-[width] duration-75 ease-linear
          "
          style={{ width: `${progress}%` }}
        />

        {/* Moving highlight (premium detail) */}
        <div
          className="absolute top-0 left-0 h-full w-12 bg-gradient-to-r from-transparent via-white/40 to-transparent blur-sm"
          style={{
            transform: `translateX(${progress * 2.2}px)`
          }}
        />
      </div>
    </div>
  );
}