"use client";
import React, { useState, useCallback, useEffect } from 'react';
import TopMenuBar from '../components/TopMenuBar';
import Dock from '../components/Dock';
import Window from '../components/Window';
import Launchpad from '../components/Launchpad';
import BootScreen from '../components/BootScreen';
import Spotlight from '../components/Spotlight';
import { AppErrorBoundary } from '../components/AppErrorBoundary';
import GenieLayer from '../components/system/GenieLayer';
import TransitionLayer from '../components/system/TransitionLayer';
import { useWindowStore } from '../store/useWindowStore';
import { playClickSound } from '../utils/audio';

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [isLaunchpadOpen, setIsLaunchpadOpen] = useState(false);

  // ── Unified Store Lifecycle ──────────────────────────────────────────
  const isBooting = useWindowStore(s => s.isBooting);
  const isShuttingDown = useWindowStore(s => s.isShuttingDown);
  const setIsBooting = useWindowStore(s => s.setIsBooting);
  const resetSimulator = useWindowStore(s => s.resetSimulator);
  const theme = useWindowStore(s => s.theme);
  const accentColor = useWindowStore(s => s.accentColor);
  
  // Spotlight State
  const isSpotlightOpen = useWindowStore(s => s.isSpotlightOpen);
  const setSpotlightOpen = useWindowStore(s => s.setSpotlightOpen);
  const setSpotlightQuery = useWindowStore(s => s.setSpotlightQuery);

  const windows = useWindowStore(s => s.windows);
  const openWindow = useWindowStore(s => s.openWindow);

  const clearFocus = useWindowStore(s => s.clearFocus);

  // ── Apply Theme & Accent to <html> ──────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-accent', accentColor);
  }, [theme, accentColor]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // ── Global Keyboard Shortcuts ────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Spotlight (CMD+Space or Ctrl+Space)
      if ((e.metaKey || e.ctrlKey) && e.code === "Space") {
        if (e.repeat) return;
        e.preventDefault();
        
        const nextState = !isSpotlightOpen;
        if (nextState) {
          setSpotlightQuery(""); // Clear query when opening
        }
        setSpotlightOpen(nextState);
      }

      // 2. Close Spotlight on ESC
      if (e.key === "Escape" && isSpotlightOpen) {
        setSpotlightOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSpotlightOpen, setSpotlightOpen, setSpotlightQuery]);

  // Listen for launchpad toggle event from Dock
  useEffect(() => {
    const handler = () => setIsLaunchpadOpen(prev => !prev);
    window.addEventListener('toggle-launchpad', handler);
    return () => window.removeEventListener('toggle-launchpad', handler);
  }, []);

  const handleLaunchpadAppClick = useCallback((appId: string, appName: string, originPos?: { x: number; y: number }) => {
    playClickSound();
    setIsLaunchpadOpen(false);
    openWindow(appId, appName, originPos);
  }, [openWindow]);

  const handleDesktopMouseDown = (e: React.MouseEvent) => {
    // Clear focus if clicking the desktop area (not a specific element)
    if (e.target === e.currentTarget) {
      clearFocus();
    }
  };

  return (
    <div 
      onMouseDown={handleDesktopMouseDown}
      className={`h-[100dvh] w-screen overflow-hidden relative isolate transition-opacity duration-1000 ease-in-out ${mounted ? 'opacity-100' : 'opacity-0'}`}
    >
      {/* ── Wallpapers (Layered Crossfade) ────────────────────────────────── */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Light Wallpaper */}
        <div
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out will-change-opacity ${
            theme === 'light' ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundImage: "url('/wallpaper_light.png')" }}
        />
        {/* Dark Wallpaper */}
        <div
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-in-out will-change-opacity ${
            theme === 'dark' ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundImage: "url('/wallpaper_dark.png')" }}
        />
      </div>

      {/* 1. Boot Screen (Triggered by isBooting in Store) */}
      {isBooting && (
        <BootScreen onComplete={() => setIsBooting(false)} />
      )}

      {/* 2. Shut Down Overlay (Triggered by isShuttingDown in Store) */}
      {isShuttingDown && (
        <div 
          className="fixed inset-0 z-[300] bg-black flex flex-col items-center justify-center cursor-default animate-in fade-in duration-1000"
          onClick={resetSimulator}
          role="button"
          aria-label="Power Button"
        >
          {/* Entirely black screen, click to "power on" */}
        </div>
      )}

      {/* 3. Spotlight Search Overlay */}
      <Spotlight />

      {/* 4. Genie Animation Layer */}
      <GenieLayer />
      <TransitionLayer />

      <div className={`absolute top-0 w-full z-[10000] transition-opacity duration-500 ${isBooting ? 'opacity-0' : 'opacity-100'}`}>
        <TopMenuBar />
      </div>
      
      {/* Desktop Area where windows live */}
      <AppErrorBoundary>
        <div className="absolute inset-0 z-0 overflow-hidden">
          {windows.map(win => (
            <Window key={win.id} id={win.id} />
          ))}
        </div>
      </AppErrorBoundary>

      <Launchpad 
        isOpen={isLaunchpadOpen}
        onClose={() => setIsLaunchpadOpen(false)}
        onAppClick={handleLaunchpadAppClick}
      />

      <div className={`transition-opacity duration-500 ${isBooting ? 'opacity-0' : 'opacity-100'}`}>
        <Dock />
      </div>
 </div>
  );
}
