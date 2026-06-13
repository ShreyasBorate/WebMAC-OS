"use client";
import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useWindowStore } from "../store/useWindowStore";

import AppleIcon from "./icons/AppleIcon";
import WifiIcon from "./icons/WifiIcon";
import BatteryIcon from "./icons/BatteryIcon";

// ─────────────────────────────────────────────────────────
// Shared Dropdown (Portal-safe, outside-click hardened)
// ─────────────────────────────────────────────────────────

const Dropdown = ({
  isOpen,
  anchorRef,
  onClose,
  children,
  align = "left"
}: {
  isOpen: boolean;
  anchorRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: React.ReactNode;
  align?: "left" | "right";
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClick = (e: MouseEvent) => {
      if (
        ref.current &&
        !ref.current.contains(e.target as Node) &&
        !anchorRef.current?.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  return (
    <div
      ref={ref}
      className={`
        absolute top-[32px] ${align === "right" ? "right-0" : "left-0"}
        min-w-[240px]
        rounded-xl
        macos-blur
        bg-white/85 dark:bg-[#1E1E1E]/80
        border border-black/[0.08] dark:border-white/[0.08]
        shadow-[0_30px_70px_rgba(0,0,0,0.4)]
        overflow-hidden
        animate-in fade-in zoom-in-95 duration-150
        py-1
      `}
    >
      {children}
    </div>
  );
};

// ─────────────────────────────────────────────────────────
// Menu Item
// ─────────────────────────────────────────────────────────

const MenuItem = ({
  label,
  onClick,
  disabled = false,
  hint
}: {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  hint?: string;
}) => (
  <div
    onClick={disabled ? undefined : onClick}
    className={`
      px-4 py-[6px] text-[13px]
      flex items-center justify-between
      mx-1.5 rounded-md
      transition-colors
      ${disabled
        ? "opacity-40 pointer-events-none"
        : "hover:bg-[var(--accent)] hover:text-white"}
    `}
  >
    <span>{label}</span>
    {hint && <span className="text-[11px] opacity-60">{hint}</span>}
  </div>
);

const Separator = () => (
  <div className="h-px bg-black/10 dark:bg-white/10 my-1.5 mx-2" />
);

// ─────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────

const TopMenuBar = React.memo(function TopMenuBar() {
  const windows = useWindowStore((s) => s.windows);
  const resetSimulator = useWindowStore((s) => s.resetSimulator);
  const setIsShuttingDown = useWindowStore((s) => s.setIsShuttingDown);
  const openWindow = useWindowStore((s) => s.openWindow);

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [time, setTime] = useState("");

  const appleRef = useRef<HTMLDivElement>(null);
  const wifiRef = useRef<HTMLDivElement>(null);
  const batteryRef = useRef<HTMLDivElement>(null);

  // ── Focused App Detection (stable)
  const activeApp = useMemo(() => {
    return windows.find((w) => w.focused)?.title ?? "Finder";
  }, [windows]);

  // ── Clock (no drift)
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(
        now.toLocaleString("en-US", {
          weekday: "short",
          hour: "numeric",
          minute: "2-digit",
          hour12: true
        })
      );
    };

    update();

    const interval = setInterval(update, 1000 * 30); // tighter sync

    return () => clearInterval(interval);
  }, []);

  // ── Menu Toggle Logic (macOS-like)
  const toggleMenu = useCallback((name: string) => {
    setActiveMenu((prev) => (prev === name ? null : name));
  }, []);

  const closeMenu = () => setActiveMenu(null);

  const openSettings = () => {
    openWindow("settings", "Settings");
    closeMenu();
  };

  // ─────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────

  return (
    <div className="
      fixed top-0 left-0 right-0 h-[30px]
      flex items-center justify-between
      px-3 z-[10000]
      text-[13px] font-medium
      macos-blur
      bg-white/75 dark:bg-black/50
      border-b border-black/[0.08] dark:border-white/[0.08]
      shadow-sm
      select-none
    ">

      {/* ───────── LEFT SIDE ───────── */}
      <div className="flex items-center">

        {/* Apple Menu */}
        <div ref={appleRef} className="relative">
          <div
            onClick={() => toggleMenu("apple")}
            className={`
              px-3 h-[30px] flex items-center rounded-md
              ${activeMenu === "apple"
                ? "bg-[var(--accent)] text-white"
                : "hover:bg-black/10 dark:hover:bg-white/10"}
            `}
          >
            <AppleIcon size={15} className="opacity-90" />
          </div>

          <Dropdown
            isOpen={activeMenu === "apple"}
            anchorRef={appleRef}
            onClose={closeMenu}
          >
            <MenuItem label="About This Mac" />
            <Separator />
            <MenuItem label="System Settings..." onClick={openSettings} />
            <MenuItem label="App Store…" />
            <Separator />
            <MenuItem label="Force Quit…" hint="⌘⌥Esc" />
            <Separator />
            <MenuItem label="Sleep" />
            <MenuItem label="Restart…" onClick={resetSimulator} />
            <MenuItem label="Shut Down…" onClick={() => setIsShuttingDown(true)} />
            <Separator />
            <MenuItem label="Lock Screen" />
          </Dropdown>
        </div>

        {/* Active App */}
        <div className="
          px-3 h-[30px] flex items-center font-semibold
          rounded-md hover:bg-black/10 dark:hover:bg-white/10
        ">
          {activeApp}
        </div>

        {/* Static Menus */}
        {["File", "Edit", "View", "Go", "Window", "Help"].map((m) => (
          <div
            key={m}
            className="px-3 h-[30px] hidden sm:flex items-center rounded-md hover:bg-black/10 dark:hover:bg-white/10"
          >
            {m}
          </div>
        ))}
      </div>

      {/* ───────── RIGHT SIDE ───────── */}
      <div className="flex items-center">

        {/* Battery */}
        <div ref={batteryRef} className="relative">
          <div
            onClick={() => toggleMenu("battery")}
            className={`
              px-2 h-[30px] flex items-center rounded-md
              ${activeMenu === "battery"
                ? "bg-[var(--accent)] text-white"
                : "hover:bg-black/10 dark:hover:bg-white/10"}
            `}
          >
            <BatteryIcon size={16} />
          </div>

          <Dropdown
            isOpen={activeMenu === "battery"}
            anchorRef={batteryRef}
            onClose={closeMenu}
            align="right"
          >
            <div className="px-4 py-2 font-semibold text-[13px]">Battery</div>
            <MenuItem label="Health: Normal" disabled />
            <MenuItem label="Power Source: Battery" disabled />
            <Separator />
            <MenuItem label="Battery Settings..." onClick={openSettings} />
          </Dropdown>
        </div>

        {/* WiFi */}
        <div ref={wifiRef} className="relative">
          <div
            onClick={() => toggleMenu("wifi")}
            className={`
              px-2 h-[30px] flex items-center rounded-md
              ${activeMenu === "wifi"
                ? "bg-[var(--accent)] text-white"
                : "hover:bg-black/10 dark:hover:bg-white/10"}
            `}
          >
            <WifiIcon size={16} />
          </div>

          <Dropdown
            isOpen={activeMenu === "wifi"}
            anchorRef={wifiRef}
            onClose={closeMenu}
            align="right"
          >
            <div className="px-4 py-2 font-semibold text-[13px] flex justify-between">
              <span>Wi-Fi</span>
              <div className="w-8 h-4 bg-[var(--accent)] rounded-full relative">
                <div className="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full" />
              </div>
            </div>
            <Separator />
            <MenuItem label="DeepMind_Internal" />
            <MenuItem label="SpaceX_Guest_WiFi" />
            <Separator />
            <MenuItem label="Wi-Fi Settings..." onClick={openSettings} />
          </Dropdown>
        </div>

        {/* Clock */}
        <div className="
          px-3 h-[30px] flex items-center
          rounded-md hover:bg-black/10 dark:hover:bg-white/10
          tabular-nums min-w-[110px] justify-end cursor-default
        ">
          {time}
        </div>

      </div>
    </div>
  );
});

export default TopMenuBar;
