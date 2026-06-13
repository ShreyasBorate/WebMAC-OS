"use client";

import React, {
  useState,
  useRef,
  useMemo,
  useEffect,
  useCallback,
} from "react";
import { useWindowStore } from "../store/useWindowStore";
import { playClickSound } from "../utils/audio";
import { checkFrameBudget } from "../hooks/useFrameBudget";
import { DOCK_ITEMS } from "./appRegistry";
import type { DockIconBounds } from "../utils/windowGeometry";

export { APP_ITEMS, DOCK_ITEMS, LAUNCHPAD_ITEM } from "./appRegistry";

const DOCK_ICON_SIZE = 48;

// ─────────────────────────────────────────────
// App Definitions
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// Dock Position Registry (Global for Genie Effect)
// ─────────────────────────────────────────────

declare global {
  interface Window {
    __DOCK_ICON_RECTS__: Record<string, DockIconBounds>;
  }
}

if (typeof window !== "undefined") {
  window.__DOCK_ICON_RECTS__ = {};
}

function Dock() {
  const windows = useWindowStore((s) => s.windows);
  const isDockAutoHide = useWindowStore((s) => s.isDockAutoHide);
  const openWindow = useWindowStore((s) => s.openWindow);
  const focusWindow = useWindowStore((s) => s.focusWindow);
  const restoreWindow = useWindowStore((s) => s.restoreWindow);

  const runningApps = useMemo(
    () => new Set(windows.map((w) => w.app)),
    [windows]
  );

  // ─────────────────────────────
  // Visibility (Auto-hide)
  // ─────────────────────────────

  const [visible, setVisible] = useState(true);
  const [isHovering, setIsHovering] = useState(false);
  const hoveringRef = useRef(false);
  const hideTimer = useRef<NodeJS.Timeout | null>(null);

  const handleGlobalMouseMove = useCallback(
    (e: MouseEvent) => {
      const fromBottom = window.innerHeight - e.clientY;

      if (fromBottom < 30) {
        if (hideTimer.current) clearTimeout(hideTimer.current);
        setVisible(true);
        return;
      }

      if (fromBottom < 80) return; // sticky zone

      if (isDockAutoHide && !hoveringRef.current) {
        if (!hideTimer.current) {
          hideTimer.current = setTimeout(() => {
            setVisible(false);
            hideTimer.current = null;
          }, 700);
        }
      }
    },
    [isDockAutoHide]
  );

  useEffect(() => {
    window.addEventListener("mousemove", handleGlobalMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [handleGlobalMouseMove]);

  // ─────────────────────────────
  // Magnification Engine (GPU optimized)
  // ─────────────────────────────

  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const centers = useRef<Record<string, number>>({});
  const mouseX = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const animating = useRef(false);
  const [bouncing, setBouncing] = useState<string | null>(null);
  const bounceTimer = useRef<NodeJS.Timeout | null>(null);

  const computeCenters = () => {
    for (const item of DOCK_ITEMS) {
      const el = itemRefs.current[item.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      centers.current[item.id] = rect.left + rect.width / 2;
      
      // Update global registry with precise center data
      if (typeof window !== "undefined") {
        // Store both rect and center for easier access by the emergence engine
        window.__DOCK_ICON_RECTS__[item.id] = {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          centerX: rect.left + rect.width / 2,
          centerY: rect.top + rect.height / 2
        };
      }
    }
  };

  const loop = () => {
    checkFrameBudget();
    if (!animating.current) return;

    const x = mouseX.current;

    for (const item of DOCK_ITEMS) {
      const el = itemRefs.current[item.id];
      const center = centers.current[item.id];

      if (!el || !center || x === null) continue;

      const dist = Math.abs(x - center);
      const radius = 180; // Larger influence area for smoother falloff

      if (dist < radius) {
        // Higher-order exponential for more "tucked" magnification falloff
        const intensity = Math.pow(1 - dist / radius, 3.5); 
        const scale = 1 + intensity * 0.95; // Slightly more magnification
        const lift = -20 * intensity; // More lift for depth
        el.style.transform = `translateY(${lift}px) scale(${scale})`;
        el.style.filter = `drop-shadow(0 ${10 * intensity}px ${20 * intensity}px rgba(0,0,0,0.3))`;
      } else {
        el.style.transform = "translateY(0) scale(1)";
        el.style.filter = "none";
      }
    }

    raf.current = requestAnimationFrame(loop);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    mouseX.current = e.clientX;

    if (!animating.current) {
      animating.current = true;
      loop();
    }
  };

  const onMouseEnter = () => {
    hoveringRef.current = true;
    setIsHovering(true);
    setVisible(true);
    computeCenters();
  };

  const onMouseLeave = () => {
    hoveringRef.current = false;
    setIsHovering(false);
    animating.current = false;
    mouseX.current = null;

    for (const item of DOCK_ITEMS) {
      const el = itemRefs.current[item.id];
      if (el) el.style.transform = "";
    }

    if (raf.current) cancelAnimationFrame(raf.current);
  };

  useEffect(() => {
    computeCenters();
    window.addEventListener("resize", computeCenters);
    return () => {
      window.removeEventListener("resize", computeCenters);
      if (raf.current) cancelAnimationFrame(raf.current);
      if (bounceTimer.current) clearTimeout(bounceTimer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  // ─────────────────────────────
  // Bounce Animation
  // ─────────────────────────────

  const triggerBounce = (id: string) => {
    setBouncing(id);

    if (bounceTimer.current) clearTimeout(bounceTimer.current);

    bounceTimer.current = setTimeout(() => {
      setBouncing(null);
    }, 650);
  };

  // ─────────────────────────────
  // Click Logic
  // ─────────────────────────────

  const handleClick = (id: string, name: string) => {
    playClickSound();

    if (id === "launchpad") {
      window.dispatchEvent(new CustomEvent("toggle-launchpad"));
      return;
    }

    const existing = windows.find((w) => w.app === id);

    if (!existing || existing.minimized) {
      triggerBounce(id);
      
      // Tahoe Causal Launch Pulse: Compression -> Rebound -> Release
      const el = itemRefs.current[id];
      if (el) {
        el.animate([
          { transform: 'scale(1) translateY(0)', filter: 'brightness(1)' },
          { transform: 'scale(1.15, 0.85) translateY(10px)', filter: 'brightness(1.1)', offset: 0.15 }, // Compression phase
          { transform: 'scale(0.9, 1.25) translateY(-20px)', filter: 'brightness(1.3)', offset: 0.4 },  // Rebound / Launch phase
          { transform: 'scale(1) translateY(0)', filter: 'brightness(1)' }
        ], {
          duration: 600,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
        });
      }
    }

    if (existing) {
      if (existing.minimized) {
        restoreWindow(existing.id);
      } else {
        focusWindow(existing.id);
      }
    } else {
      const el = itemRefs.current[id];
      let origin;

      if (el) {
        const rect = el.getBoundingClientRect();
        origin = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }

      openWindow(id, name, origin);
    }
  };

  // ─────────────────────────────
  // Render
  // ─────────────────────────────

  const shouldShow = !isDockAutoHide || visible || isHovering;

  return (
    <div
      className={`fixed bottom-0 left-0 w-full flex justify-center pb-3 z-[9999] transition-transform duration-300 ${
        shouldShow ? "translate-y-0" : "translate-y-[120%]"
      }`}
      onMouseMove={onMouseMove}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="relative flex items-end gap-2.5 px-2.5 py-2 rounded-2xl macos-blur bg-white/10 dark:bg-white/[0.05] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">

        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isRunning = runningApps.has(item.id);
          const isBouncing = bouncing === item.id;

          return (
            <div key={item.id} className="relative flex flex-col items-center">

              {/* Icon */}
              <button
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                onClick={() => handleClick(item.id, item.name)}
                className="w-12 h-12 origin-bottom will-change-transform"
              >
                <div
                  className={`w-full h-full ${
                    isBouncing ? "animate-dock-bounce" : ""
                  }`}
                >
                  <Icon size={DOCK_ICON_SIZE} className="pointer-events-none select-none" />
                </div>
              </button>

              {/* Running Indicator */}
              <div
                className={`mt-1 w-1 h-1 rounded-full transition-opacity ${
                  isRunning ? "opacity-100 bg-white" : "opacity-0"
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default React.memo(Dock);
