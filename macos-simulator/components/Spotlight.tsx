"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback
} from "react";
import { useWindowStore } from "../store/useWindowStore";
import CalculatorIcon from "./icons/CalculatorIcon";
import SearchIcon from "./icons/SearchIcon";
import { APP_ITEMS, type AppItem } from "./appRegistry";

import { evaluateExpression } from "./apps/Calculator/engine/core";
import { convertUnit } from "./apps/Calculator/engine/units";

const SPOTLIGHT_TOP_ICON_SIZE = 24;
const SPOTLIGHT_APP_ICON_SIZE = 20;

export default function Spotlight() {
  const isOpen = useWindowStore(s => s.isSpotlightOpen);
  const query = useWindowStore(s => s.spotlightQuery);
  const setOpen = useWindowStore(s => s.setSpotlightOpen);
  const setQuery = useWindowStore(s => s.setSpotlightQuery);
  const openWindow = useWindowStore(s => s.openWindow);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // ─────────────────────────────────────────────
  // Engine Evaluation (Math / Units)
  // ─────────────────────────────────────────────

  const engineResult = useMemo(() => {
    if (!query.trim()) return null;

    // 1. Try Unit Conversion FIRST
    const unitMatch = query.match(/^\s*([\d.]+)\s*([a-zA-Z]+)\s+(to|in)\s+([a-zA-Z]+)\s*$/i);
    if (unitMatch) {
      const val = parseFloat(unitMatch[1]);
      const res = convertUnit(val, unitMatch[2], unitMatch[4]);
      if (!res.error) {
        return { 
          type: "unit", 
          title: `${res.formatted} ${unitMatch[4].toLowerCase()}`, 
          subtitle: query, 
          rawValue: res.value 
        };
      }
    }

    // 2. Try Math Expression
    const isMath = /^[\d()+\-*/^.\s]+$|(sin|cos|tan|log|sqrt|pi|e)/i.test(query);
    if (isMath && !/\b(to|in)\b/i.test(query)) {
      const res = evaluateExpression(query, "scientific");
      if (!res.error && res.value !== "Error" && res.formatted !== "Error" && res.value !== undefined) {
        return { 
          type: "math", 
          title: `= ${res.formatted}`, 
          subtitle: query, 
          rawValue: String(res.value) 
        };
      }
    }

    return null;
  }, [query]);

  // ─────────────────────────────────────────────
  // App Results
  // ─────────────────────────────────────────────

  const appResults = useMemo(() => {
    if (!query.trim()) return APP_ITEMS;

    const q = query.toLowerCase();

    return APP_ITEMS.filter(app =>
      app.name.toLowerCase().includes(q)
    );
  }, [query]);

  const totalItems = (engineResult ? 1 : 0) + appResults.length;

  // ─────────────────────────────────────────────
  // Reset selection safely
  // ─────────────────────────────────────────────

  useEffect(() => {
    setSelectedIndex(0);
  }, [totalItems]);

  // ─────────────────────────────────────────────
  // Focus (RAF > setTimeout)
  // ─────────────────────────────────────────────

  useEffect(() => {
    if (!isOpen) return;

    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  // ─────────────────────────────────────────────
  // Lock scroll (critical UX)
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
  // Open App (stable)
  // ─────────────────────────────────────────────

  const openApp = useCallback(
    (app: AppItem) => {
      openWindow(app.id, app.name);
      setOpen(false);
      setQuery("");
    },
    [openWindow, setOpen, setQuery]
  );

  const setCalculatorValue = useWindowStore(s => s.setCalculatorValue);

  const executeEngine = useCallback(() => {
    if (engineResult) {
      openWindow("calculator", "Calculator");
      setCalculatorValue(String(engineResult.rawValue));
      setOpen(false);
      setQuery("");
    }
  }, [engineResult, openWindow, setCalculatorValue, setOpen, setQuery]);

  // ─────────────────────────────────────────────
  // Keyboard Navigation (robust)
  // ─────────────────────────────────────────────

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (totalItems === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(i => (i + 1) % totalItems);
        break;

      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(i => (i - 1 + totalItems) % totalItems);
        break;

      case "Enter":
        e.preventDefault();
        if (engineResult && selectedIndex === 0) {
          executeEngine();
        } else {
          const appIndex = engineResult ? selectedIndex - 1 : selectedIndex;
          if (appResults[appIndex]) openApp(appResults[appIndex]);
        }
        break;

      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh]"
      onClick={() => setOpen(false)}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[20px]" />

      {/* Panel */}
      <div
        className="
          relative w-[670px]
          bg-white/80 dark:bg-[#1E1E1E]/80
          macos-blur
          border border-black/10 dark:border-white/10
          rounded-xl overflow-hidden

          shadow-[0_40px_100px_rgba(0,0,0,0.55)]

          transform-gpu will-change-[opacity,transform]
          transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]
          animate-[spotlight-in_0.32s_cubic-bezier(0.2,0.8,0.2,1)]
        "
        onClick={e => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center px-6 py-5 border-b border-black/10 dark:border-white/10">
          <SearchIcon className="mr-4 text-[var(--accent)]" size={26} />

          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Spotlight Search"
            className="
              w-full bg-transparent
              text-3xl font-light tracking-tight
              text-black dark:text-white

              placeholder-black/20 dark:placeholder-white/20
              outline-none
            "
          />
        </div>

        {/* Results */}
        {totalItems > 0 ? (
          <div className="max-h-[420px] overflow-y-auto py-3">
            
            {/* Top Result: Engine */}
            {engineResult && (
              <>
                <div className="px-6 py-1 text-[11px] font-bold opacity-30 uppercase tracking-[0.05em] mb-1">
                  Top Result
                </div>
                <div
                  onClick={executeEngine}
                  onMouseEnter={() => setSelectedIndex(0)}
                  className={`
                    flex items-center px-6 py-3.5 mx-2.5 mb-3 rounded-lg
                    transition-all duration-100 cursor-default

                    ${
                      selectedIndex === 0
                        ? "bg-[var(--accent)] text-white shadow-lg shadow-[var(--accent)]/30"
                        : "hover:bg-black/5 dark:hover:bg-white/5"
                    }
                  `}
                >
                  <div className="w-7 h-7 shrink-0 mr-4 flex items-center justify-center">
                    <CalculatorIcon size={SPOTLIGHT_TOP_ICON_SIZE} />
                  </div>

                  <div className="flex flex-col">
                    <span className="text-xl font-medium tracking-tight">
                      {engineResult.title}
                    </span>
                    <span className="text-xs opacity-60">
                      {engineResult.type === "math" ? "Calculator" : "Unit Conversion"}
                    </span>
                  </div>

                  {selectedIndex === 0 && (
                    <span className="ml-auto text-xs opacity-60">
                      ↩ Open
                    </span>
                  )}
                </div>
              </>
            )}

            {appResults.length > 0 && (
              <>
                <div className="px-5 py-1 text-[11px] font-semibold opacity-40 uppercase tracking-wider">
                  Applications
                </div>

                {appResults.map((app, i) => {
                  const Icon = app.icon;
                  const actualIndex = engineResult ? i + 1 : i;
                  const active = actualIndex === selectedIndex;

                  return (
                    <div
                      key={app.id}
                      onClick={() => openApp(app)}
                      onMouseEnter={() => setSelectedIndex(actualIndex)}
                      className={`
                        flex items-center px-5 py-2 mx-2 rounded-lg
                        transition-colors cursor-default

                        ${
                          active
                            ? "bg-[var(--accent)] text-white"
                            : "hover:bg-black/5 dark:hover:bg-white/5"
                        }
                      `}
                    >
                      <div className="w-6 h-6 shrink-0 mr-3 flex items-center justify-center">
                        <Icon size={SPOTLIGHT_APP_ICON_SIZE} />
                      </div>

                      <span className="text-[15px] font-medium">
                        {app.name}
                      </span>

                      {active && (
                        <span className="ml-auto text-xs opacity-60">
                          ↩ Open
                        </span>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        ) : (
          <div className="py-12 text-center opacity-50">
            <p className="text-lg">No results for “{query}”</p>
            <p className="text-sm">
              Try a calculation like “12 * 4” or “10 cm to inch”
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
