"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";
import { APP_ITEMS } from "./appRegistry";

type LaunchpadProps = {
  isOpen: boolean;
  onClose: () => void;
  onAppClick: (
    id: string,
    name: string,
    originPos?: { x: number; y: number }
  ) => void;
};

function Launchpad({ isOpen, onClose, onAppClick }: LaunchpadProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const containerRef = useRef<HTMLDivElement>(null);

  // ─────────────────────────────────────────────
  // Controlled Mount Lifecycle (no flicker)
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      return;
    }

    const t = setTimeout(() => setShouldRender(false), 280);
    return () => clearTimeout(t);
  }, [isOpen]);

  // ─────────────────────────────────────────────
  // Focus Management (macOS-like)
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;

    const raf = requestAnimationFrame(() => {
      containerRef.current?.focus();
    });

    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  // ─────────────────────────────────────────────
  // Keyboard Handling
  // ─────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (!isOpen) return;

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  // ─────────────────────────────────────────────
  // Prevent Background Scroll (pro UX detail)
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;

    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = original;
    };
  }, [isOpen]);

  // ─────────────────────────────────────────────
  // Click Handler (stable + precise)
  // ─────────────────────────────────────────────
  const handleAppClick = (
    e: React.MouseEvent<HTMLDivElement>,
    id: string,
    name: string
  ) => {
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();

    onAppClick(id, name, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    });
  };

  if (!shouldRender) return null;

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      onClick={onClose}
      className={`
        fixed inset-0 z-[60]
        flex flex-col items-center pt-24

        transform-gpu will-change-[opacity,transform]
        transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]

        select-none outline-none

        ${
          isOpen
            ? "opacity-100 scale-100 bg-black/40 backdrop-blur-2xl"
            : "opacity-0 scale-[1.06] bg-black/20 backdrop-blur-md pointer-events-none"
        }
      `}
    >

      {/* ───────── Search Bar (macOS style placeholder) ───────── */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="
          w-64 h-9 mb-16
          rounded-full
          bg-white/10 border border-white/20

          backdrop-blur-md

          flex items-center justify-center

          text-white/60 text-sm tracking-wide
          transition-all
        "
      >
        Search
      </div>

      {/* ───────── App Grid ───────── */}
      <div className="
        grid
        grid-cols-4 sm:grid-cols-5 md:grid-cols-7
        gap-x-10 gap-y-16
        px-10 w-full max-w-6xl
      ">
        {APP_ITEMS.map((app) => {
          const Icon = app.icon;

          return (
            <div
              key={app.id}
              onClick={(e) => handleAppClick(e, app.id, app.name)}
              className="
                group
                flex flex-col items-center gap-2
                cursor-pointer
              "
            >

              {/* Icon */}
              <div
                className="
                  w-20 h-20 md:w-24 md:h-24

                  transform-gpu will-change-transform
                  transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]

                  group-hover:scale-[1.18]
                  group-active:scale-[0.94]

                  drop-shadow-[0_20px_40px_rgba(0,0,0,0.45)]
                "
              >
                <Icon className="w-full h-full pointer-events-none select-none" />
              </div>

              {/* Label */}
              <span
                className="
                  text-white text-sm font-medium tracking-wide
                  text-center truncate w-full

                  drop-shadow-md
                  transition-opacity duration-200

                  group-hover:opacity-90
                "
              >
                {app.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default React.memo(Launchpad);
