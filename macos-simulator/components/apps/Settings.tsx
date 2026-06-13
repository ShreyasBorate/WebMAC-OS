"use client";
import React, { useState } from "react";
import { useWindowStore } from "../../store/useWindowStore";
import WifiIcon from '../icons/WifiIcon';
import BluetoothIcon from '../icons/BluetoothIcon';
import PaletteIcon from '../icons/PaletteIcon';
import DesktopIcon from '../icons/DesktopIcon';
import VolumeIcon from '../icons/VolumeIcon';
import SettingsIcon from '../icons/SettingsIcon';

type Section =
  | "general"
  | "wifi"
  | "bluetooth"
  | "appearance"
  | "desktop-dock"
  | "sound";

function SunModeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonModeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
    </svg>
  );
}

export default function Settings() {
  const [active, setActive] = useState<Section>("general");

  const sidebarItems = [
    { id: "general", label: "General", icon: <SettingsIcon size={18} /> },
    { id: "wifi", label: "Wi-Fi", icon: <WifiIcon size={18} /> },
    { id: "bluetooth", label: "Bluetooth", icon: <BluetoothIcon size={18} /> },
    { id: "appearance", label: "Appearance", icon: <PaletteIcon size={18} /> },
    { id: "desktop-dock", label: "Desktop & Dock", icon: <DesktopIcon size={18} /> },
    { id: "sound", label: "Sound", icon: <VolumeIcon size={18} /> },
  ];

  return (
    <div className="w-full h-full flex bg-white dark:bg-[#1c1c1e] text-black dark:text-white rounded-b-xl overflow-hidden transition-colors duration-300">

      {/* SIDEBAR */}
      <div className="w-[260px] bg-black/5 dark:bg-black/20 backdrop-blur-xl border-r border-black/5 dark:border-white/10 p-3">
        <div className="flex flex-col gap-1">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActive(item.id as Section)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all
                ${active === item.id
                  ? "bg-[var(--accent)] text-white"
                  : "text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5"}
              `}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* CONTENT */}
      <div className="flex-1 p-6 overflow-y-auto">
        {active === "general" && <General />}
        {active === "wifi" && <WiFi />}
        {active === "bluetooth" && <Bluetooth />}
        {active === "appearance" && <Appearance />}
        {active === "desktop-dock" && <DesktopDock />}
        {active === "sound" && <Sound />}
      </div>
    </div>
  );
}

function General() {
  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-2xl font-semibold mb-4">General</h2>
      <p className="text-gray-500 dark:text-gray-400">System information and preferences.</p>
    </div>
  );
}

function WiFi() {
  const [enabled, setEnabled] = useState(true);

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-2xl font-semibold mb-6">Wi-Fi</h2>

      <div className="flex items-center justify-between bg-black/5 dark:bg-white/5 p-4 rounded-xl border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-3">
          <WifiIcon size={20} className="text-gray-500 dark:text-gray-400" />
          <span className="font-medium">Wi-Fi</span>
        </div>

        <button
          onClick={() => setEnabled(!enabled)}
          className="w-12 h-6 rounded-full transition relative"
          style={{ backgroundColor: enabled ? 'var(--accent)' : '#9ca3af' }}
        >
          <div
            className={`w-5 h-5 bg-white rounded-full transition transform absolute top-[0.5px] ${
              enabled ? "translate-x-6" : "translate-x-[2px]"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

function Bluetooth() {
  const [enabled, setEnabled] = useState(false);

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-2xl font-semibold mb-6">Bluetooth</h2>

      <div className="flex items-center justify-between bg-black/5 dark:bg-white/5 p-4 rounded-xl border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-3">
          <BluetoothIcon size={20} className="text-gray-500 dark:text-gray-400" />
          <span className="font-medium">Bluetooth</span>
        </div>

        <button
          onClick={() => setEnabled(!enabled)}
          className="w-12 h-6 rounded-full transition relative"
          style={{ backgroundColor: enabled ? 'var(--accent)' : '#9ca3af' }}
        >
          <div
            className={`w-5 h-5 bg-white rounded-full transition transform absolute top-[0.5px] ${
              enabled ? "translate-x-6" : "translate-x-[2px]"
            }`}
          />
        </button>
      </div>
    </div>
  );
}

const ACCENT_COLORS = [
  { name: "Orange", id: "orange", value: "#f97316" },
  { name: "Blue",   id: "blue",   value: "#3b82f6" },
  { name: "Purple", id: "purple", value: "#a855f7" },
  { name: "Pink",   id: "pink",   value: "#ec4899" },
  { name: "Green",  id: "green",  value: "#22c55e" },
  { name: "Red",    id: "red",    value: "#ef4444" },
  { name: "Yellow", id: "yellow", value: "#eab308" },
];

function Appearance() {
  const theme = useWindowStore(s => s.theme);
  const setTheme = useWindowStore(s => s.setTheme);
  const accentColor = useWindowStore(s => s.accentColor);
  const setAccentColor = useWindowStore(s => s.setAccentColor);

  return (
    <div className="animate-in fade-in duration-300 flex flex-col gap-6">
      <h2 className="text-2xl font-semibold">Appearance</h2>

      {/* Light / Dark Mode */}
      <div className="bg-black/5 dark:bg-white/5 p-5 rounded-xl border border-black/5 dark:border-white/10 flex flex-col gap-4">
        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Mode</p>
        <div className="flex gap-4">
          {(["light", "dark"] as const).map(m => (
            <button
              key={m}
              onClick={() => setTheme(m)}
              className={`flex flex-col items-center gap-2 px-6 py-4 rounded-xl border transition-all capitalize font-medium ${
                theme === m
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-black dark:text-white"
                  : "border-black/5 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              <span className="text-2xl">{m === "dark" ? <MoonModeIcon /> : <SunModeIcon />}</span>
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Accent Color Picker */}
      <div className="bg-black/5 dark:bg-white/5 p-5 rounded-xl border border-black/5 dark:border-white/10 flex flex-col gap-4">
        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Accent Color</p>
        <div className="flex gap-3 flex-wrap">
          {ACCENT_COLORS.map(c => (
            <button
              key={c.id}
              title={c.name}
              onClick={() => setAccentColor(c.id)}
              className={`w-9 h-9 rounded-full transition-all border-2 ${
                accentColor === c.id
                  ? "border-white scale-110 shadow-lg"
                  : "border-transparent hover:scale-105"
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Sound() {
  const [volume, setVolume] = useState(50);

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-2xl font-semibold mb-6">Sound</h2>
      
      <div className="bg-black/5 dark:bg-white/5 p-6 rounded-xl border border-black/5 dark:border-white/10 flex flex-col gap-4">
        <label className="text-gray-500 dark:text-gray-400 font-medium">Output Volume</label>
        <div className="flex items-center gap-4">
          <VolumeIcon size={18} className="text-gray-500 dark:text-gray-400" />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full h-1.5 bg-black/10 dark:bg-white/10 rounded-lg appearance-none cursor-pointer"
            style={{ accentColor: 'var(--accent)' }}
          />
          <VolumeIcon size={18} className="text-gray-500 dark:text-gray-400" />
        </div>
      </div>
    </div>
  );
}

function DesktopDock() {
  const isDockAutoHide = useWindowStore(s => s.isDockAutoHide);
  const setDockAutoHide = useWindowStore(s => s.setDockAutoHide);

  return (
    <div className="animate-in fade-in duration-300 flex flex-col gap-6">
      <h2 className="text-2xl font-semibold">Desktop & Dock</h2>

      <div className="bg-black/5 dark:bg-white/5 p-5 rounded-xl border border-black/5 dark:border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="font-medium">Automatically hide and show the Dock</span>
          <button
            onClick={() => setDockAutoHide(!isDockAutoHide)}
            className="w-12 h-6 rounded-full transition relative"
            style={{ backgroundColor: isDockAutoHide ? 'var(--accent)' : '#9ca3af' }}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full transition transform absolute top-[0.5px] ${
                isDockAutoHide ? "translate-x-6" : "translate-x-[2px]"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

