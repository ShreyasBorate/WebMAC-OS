"use client";
import React, { useRef, useEffect, useState, useCallback } from "react";
import ReactDOM from "react-dom";
import { useWindowStore } from "../store/useWindowStore";
import { useShallow } from "zustand/shallow";
import GenieEffect from "./system/GenieEffect";

import Notes from "./apps/Notes";
import Safari from "./apps/Safari";
import Calculator from "./apps/Calculator/CalculatorUI";
import Clock from "./apps/Clock";
import Settings from "./apps/Settings";
import {
  clampWindowBounds,
  getDockFallbackTarget,
  getWindowMinimumSize,
  getWorkspaceBounds,
  isWindowResizeLocked,
  type DockIconBounds,
} from "../utils/windowGeometry";

// ── Types ───────────────────────────────────────────────────────────────

type Props = { id: string };
type ResizeDir = "x" | "y" | "both";

// ── Helpers ─────────────────────────────────────────────────────────────

function setBodySelectionDisabled(disabled: boolean) {
  document.body.style.userSelect = disabled ? "none" : "";
  if (disabled) {
    document.body.style.setProperty("-webkit-user-select", "none");
  } else {
    document.body.style.removeProperty("-webkit-user-select");
  }
}

function cloneForAnimation(el: HTMLElement): HTMLElement {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.style.transform = "none";
  clone.style.transition = "none";
  clone.style.margin = "0";
  clone.style.opacity = "1";
  clone.style.visibility = "visible";
  clone.style.pointerEvents = "none";
  return clone;
}

// ── Component ───────────────────────────────────────────────────────────

export default function Window({ id }: Props) {
  const {
    win,
    focusedWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    commitMinimize,
    restoreWindow,
    commitRestore,
    startMaximize,
    commitMaximize,
    startUnmaximize,
    commitUnmaximize,
    updatePosition,
    updateSize,
    calcMode,
    isDockAutoHide,
  } = useWindowStore(
    useShallow((s) => ({
      win: s.windows.find((w) => w.id === id),
      focusedWindowId: s.focusedWindowId,
      focusWindow: s.focusWindow,
      closeWindow: s.closeWindow,
      minimizeWindow: s.minimizeWindow,
      commitMinimize: s.commitMinimize,
      restoreWindow: s.restoreWindow,
      commitRestore: s.commitRestore,
      startMaximize: s.startMaximize,
      commitMaximize: s.commitMaximize,
      startUnmaximize: s.startUnmaximize,
      commitUnmaximize: s.commitUnmaximize,
      updatePosition: s.updatePosition,
      updateSize: s.updateSize,
      calcMode: s.calcMode,
      isDockAutoHide: s.isDockAutoHide,
    }))
  );

  // ── Derived state ───────────────────────────────────────────────────
  const app           = win?.app           ?? "";
  const minimized     = win?.minimized     ?? false;
  const fullscreen    = win?.fullscreen    ?? false;
  const title         = win?.title         ?? "";
  const x             = win?.x             ?? 0;
  const y             = win?.y             ?? 0;
  const width         = win?.width         ?? 800;
  const height        = win?.height        ?? 500;
  const zIndex        = win?.zIndex        ?? 1000;
  const animationState = win?.animationState ?? "idle";

  const isFullscreen   = fullscreen && app !== "calculator";
  const minSize        = getWindowMinimumSize(app, calcMode);
  const isResizeLocked = isWindowResizeLocked(app, calcMode);
  const isAnimating    = animationState !== "idle";

  // ── Local state ──────────────────────────────────────────────────────
  const [mounted,   setMounted]   = useState(false);
  const [closing,   setClosing]   = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // ── Refs ─────────────────────────────────────────────────────────────
  const frameRef   = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Drag state — mutable, never triggers re-render
  const drag = useRef({
    active: false,
    startMouseX: 0,
    startMouseY: 0,
    startWinX: 0,
    startWinY: 0,
  });

  // Resize state — mutable
  const resize = useRef({
    active: false,
    dir: "both" as ResizeDir,
    startMouseX: 0,
    startMouseY: 0,
    startW: 0,
    startH: 0,
  });

  // ── Genie animation params (captured once at animation start) ─────────
  const genieParams = useRef<{
    startRect: DOMRect;
    targetRect: DockIconBounds;
    content: HTMLElement;
  } | null>(null);

  // ── Transition animation params ───────────────────────────────────────
  const transitionParams = useRef<{
    sourceRect: DOMRect;
    targetRect: DOMRect;
    content: HTMLElement;
  } | null>(null);

  // ── Animation type refs (set at start, read in callbacks — no stale closure) ──
  const genieAnimTypeRef      = useRef<"minimizing" | "restoring" | null>(null);
  const transitionAnimTypeRef = useRef<"maximizing" | "unmaximizing" | null>(null);

  // Pre-captured source rect — must be grabbed BEFORE the store action changes geometry.
  const preCapturedSourceRect = useRef<DOMRect | null>(null);

  // ── Portal roots ──────────────────────────────────────────────────────
  const [genieRoot,      setGenieRoot]      = useState<Element | null>(null);
  const [transitionRoot, setTransitionRoot] = useState<Element | null>(null);

  useEffect(() => {
    setGenieRoot(document.getElementById("genie-root"));
    setTransitionRoot(document.getElementById("transition-root"));
  }, []);

  // ── Mount animation ───────────────────────────────────────────────────
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // ── Focus management ──────────────────────────────────────────────────
  useEffect(() => {
    if (focusedWindowId === id && mounted && !minimized && !closing && !isAnimating) {
      requestAnimationFrame(() => contentRef.current?.focus());
    }
  }, [focusedWindowId, mounted, minimized, closing, isAnimating, id]);

  // ── Animation state machine ───────────────────────────────────────────
  // We track the previous animationState to detect rising edges.
  const prevAnimState = useRef(animationState);

  useEffect(() => {
    const prev = prevAnimState.current;
    prevAnimState.current = animationState;

    console.log(`[WINDOW LOG] animationState changed in Window ${id}: prev='${prev}', current='${animationState}', mounted=${mounted}, minimized=${minimized}`);

    if (!mounted || !win || !frameRef.current) {
      console.log(`[WINDOW LOG] Animation state machine hook skipped. mounted=${mounted}, winExists=${!!win}, frameRefExists=${!!frameRef.current}`);
      return;
    }

    // ── Minimize: capture params, then let portal render GenieEffect ────
    if (animationState === "minimizing" && prev === "idle") {
      console.log(`[WINDOW LOG] Minimize sequence starting for: ${id}`);
      const startRect = frameRef.current.getBoundingClientRect();
      console.log(`[WINDOW LOG] captured startRect for minimize:`, startRect ? { left: startRect.left, top: startRect.top, width: startRect.width, height: startRect.height } : 'null');
      if (!startRect || startRect.width === 0 || startRect.height === 0) {
        console.warn(`[WINDOW LOG] startRect is invalid for minimize! Skipping animation and committing minimize directly.`);
        commitMinimize(id);
        return;
      }
      const targetRect =
        (window as any).__DOCK_ICON_RECTS__?.[app] ?? getDockFallbackTarget();
      console.log(`[WINDOW LOG] captured targetRect for minimize (from dock icon):`, targetRect);
      console.log(`[WINDOW LOG] creating clone for minimize animation`);
      const content = cloneForAnimation(frameRef.current);
      genieParams.current      = { startRect, targetRect, content };
      genieAnimTypeRef.current = "minimizing";
      console.log(`[WINDOW LOG] Genie minimize params initialized. Portal should render GenieEffect now.`);
    }

    // ── Restore: same capture (frame is visibility:hidden but still in layout) ─
    if (animationState === "restoring" && prev === "idle") {
      console.log(`[WINDOW LOG] Restore sequence starting for: ${id}`);
      const startRect = frameRef.current.getBoundingClientRect();
      console.log(`[WINDOW LOG] captured startRect for restore (hidden frame):`, startRect ? { left: startRect.left, top: startRect.top, width: startRect.width, height: startRect.height } : 'null');
      if (!startRect || startRect.width === 0 || startRect.height === 0) {
        console.warn(`[WINDOW LOG] startRect is invalid for restore! Skipping animation and committing restore directly.`);
        commitRestore(id);
        requestAnimationFrame(() => focusWindow(id));
        return;
      }
      const targetRect =
        (window as any).__DOCK_ICON_RECTS__?.[app] ?? getDockFallbackTarget();
      console.log(`[WINDOW LOG] captured targetRect for restore (dock icon target):`, targetRect);
      console.log(`[WINDOW LOG] creating clone for restore animation`);
      const content = cloneForAnimation(frameRef.current);
      genieParams.current      = { startRect, targetRect, content };
      genieAnimTypeRef.current = "restoring";
      console.log(`[WINDOW LOG] Genie restore params initialized. Portal should render GenieEffect now.`);
    }

    // ── Maximize / Unmaximize: build transition params ───────────────────
    if (
      (animationState === "maximizing" || animationState === "unmaximizing") &&
      prev === "idle"
    ) {
      console.log(`[WINDOW LOG] Maximize/Unmaximize sequence starting for: ${id}, type: ${animationState}`);
      const sourceRect = preCapturedSourceRect.current;
      preCapturedSourceRect.current = null; // consume
      console.log(`[WINDOW LOG] preCapturedSourceRect:`, sourceRect ? { left: sourceRect.left, top: sourceRect.top, width: sourceRect.width, height: sourceRect.height } : 'null');
      if (!sourceRect || !frameRef.current) {
        console.warn(`[WINDOW LOG] sourceRect is invalid for transition! Committing immediately without animation.`);
        if (animationState === "maximizing")   commitMaximize(id);
        else                                    commitUnmaximize(id);
        requestAnimationFrame(() => focusWindow(id));
        return;
      }
      const targetRect = new DOMRect(x, y, width, height);
      console.log(`[WINDOW LOG] targetRect for transition:`, { left: targetRect.left, top: targetRect.top, width: targetRect.width, height: targetRect.height });
      const content    = cloneForAnimation(frameRef.current);
      transitionParams.current      = { sourceRect, targetRect, content };
      transitionAnimTypeRef.current = animationState as "maximizing" | "unmaximizing";
      console.log(`[WINDOW LOG] Transition params initialized. Portal should render TransitionEffect now.`);
    }
  }, [animationState, mounted, win, id, app, commitMinimize, commitRestore, focusWindow, isDockAutoHide, x, y, width, height]);

  // ── Genie complete callback ───────────────────────────────────────────
  const handleGenieComplete = useCallback(() => {
    const type = genieAnimTypeRef.current;
    console.log(`[WINDOW LOG] handleGenieComplete callback fired for: ${id}, type=${type}`);
    genieParams.current      = null;
    genieAnimTypeRef.current = null;
    if (type === "minimizing") {
      console.log(`[WINDOW LOG] calling commitMinimize from handleGenieComplete`);
      commitMinimize(id);
    } else if (type === "restoring") {
      console.log(`[WINDOW LOG] calling commitRestore from handleGenieComplete`);
      commitRestore(id);
      requestAnimationFrame(() => {
        console.log(`[WINDOW LOG] calling focusWindow for: ${id} post-restore`);
        focusWindow(id);
      });
    } else {
      console.warn(`[WINDOW LOG] handleGenieComplete fired but genieAnimTypeRef was null or unknown: ${type}`);
    }
  }, [id, commitMinimize, commitRestore, focusWindow]);

  // ── Transition complete callback ──────────────────────────────────────
  const handleTransitionComplete = useCallback(() => {
    const type = transitionAnimTypeRef.current;
    console.log(`[WINDOW LOG] handleTransitionComplete callback fired for: ${id}, type=${type}`);
    transitionParams.current      = null;
    transitionAnimTypeRef.current = null;
    if (type === "maximizing") {
      console.log(`[WINDOW LOG] calling commitMaximize from handleTransitionComplete`);
      commitMaximize(id);
    } else if (type === "unmaximizing") {
      console.log(`[WINDOW LOG] calling commitUnmaximize from handleTransitionComplete`);
      commitUnmaximize(id);
    }
    requestAnimationFrame(() => {
      console.log(`[WINDOW LOG] calling focusWindow for: ${id} post-transition`);
      focusWindow(id);
    });
  }, [id, commitMaximize, commitUnmaximize, focusWindow]);

  // ── Guard: bail early if window removed from store ────────────────────
  if (!win) return null;

  // ── Visibility ────────────────────────────────────────────────────────
  // Rule: only the real window OR the animation clone is visible — never both.
  // When animating (genie/transition), hide the real window frame.
  const isHidden =
    !mounted ||
    closing ||
    minimized ||
    isAnimating;

  // ── Drag handlers (DOM-only during drag, Zustand commit on pointerup) ──

  const handlePointerDownDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || e.detail > 1) return;
    if ((e.target as HTMLElement).closest("button")) return;
    focusWindow(id);
    if (isFullscreen) return;

    e.currentTarget.setPointerCapture(e.pointerId);

    drag.current = {
      active: true,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startWinX: x,
      startWinY: y,
    };

    setIsDragging(true);
    setBodySelectionDisabled(true);
  };

  const handlePointerMoveDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startMouseX;
    const dy = e.clientY - drag.current.startMouseY;
    // Apply directly to DOM — zero Zustand writes during drag
    if (frameRef.current) {
      frameRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
  };

  const handlePointerUpDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const dx = e.clientX - drag.current.startMouseX;
    const dy = e.clientY - drag.current.startMouseY;
    const rawX = drag.current.startWinX + dx;
    const rawY = drag.current.startWinY + dy;

    // Clamp locally (same logic as store.updatePosition)
    const workspace  = getWorkspaceBounds({ isDockAutoHide });
    const bounds     = clampWindowBounds({ x: rawX, y: rawY, width, height }, workspace, minSize);

    // 1. Commit position to DOM directly (no flash)
    if (frameRef.current) {
      frameRef.current.style.left      = bounds.x + "px";
      frameRef.current.style.top       = bounds.y + "px";
      frameRef.current.style.transform = "";
    }

    // 2. Sync Zustand — next React render is a visual no-op
    updatePosition(id, bounds.x, bounds.y);

    setIsDragging(false);
    setBodySelectionDisabled(false);
  };

  // ── Resize handlers ──────────────────────────────────────────────────

  const handlePointerDownResize = (e: React.PointerEvent<HTMLElement>, dir: ResizeDir) => {
    e.stopPropagation();
    focusWindow(id);

    resize.current = {
      active: true,
      dir,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startW: width,
      startH: height,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
    setBodySelectionDisabled(true);
  };

  const handlePointerMoveResize = (e: React.PointerEvent<HTMLElement>) => {
    if (!resize.current.active) return;
    const dx  = e.clientX - resize.current.startMouseX;
    const dy  = e.clientY - resize.current.startMouseY;
    const dir = resize.current.dir;
    let newW  = resize.current.startW;
    let newH  = resize.current.startH;
    if (dir === "x" || dir === "both") newW = Math.max(minSize.width,  newW + dx);
    if (dir === "y" || dir === "both") newH = Math.max(minSize.height, newH + dy);
    updateSize(id, newW, newH);
  };

  const handlePointerUpResize = (e: React.PointerEvent<HTMLElement>) => {
    if (!resize.current.active) return;
    resize.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const dx  = e.clientX - resize.current.startMouseX;
    const dy  = e.clientY - resize.current.startMouseY;
    const dir = resize.current.dir;
    let newW  = resize.current.startW;
    let newH  = resize.current.startH;
    if (dir === "x" || dir === "both") newW = Math.max(minSize.width,  newW + dx);
    if (dir === "y" || dir === "both") newH = Math.max(minSize.height, newH + dy);
    updateSize(id, newW, newH);
    setBodySelectionDisabled(false);
  };

  // ── Maximize toggle ──────────────────────────────────────────────────
  const toggleMaximize = () => {
    focusWindow(id);
    if (!win || app === "calculator" || isAnimating) return;
    // Capture the visual rect NOW — before the store action changes x/y/w/h.
    // The useEffect will read preCapturedSourceRect.current as the sourceRect.
    preCapturedSourceRect.current = frameRef.current?.getBoundingClientRect() ?? null;
    if (isFullscreen) {
      startUnmaximize(id);
    } else {
      startMaximize(id);
    }
  };

  // ── Close ────────────────────────────────────────────────────────────
  const handleClose = () => {
    setClosing(true);
    setTimeout(() => closeWindow(id), 260);
  };

  // ── App content ──────────────────────────────────────────────────────
  const renderApp = () => {
    switch (app) {
      case "finder": return (
        <div className="w-full h-full flex flex-col bg-white dark:bg-[#1e1e1e] text-black dark:text-white">
          <div className="flex-1 flex items-center justify-center flex-col gap-3 select-none opacity-40">
            <svg viewBox="0 0 64 64" width="64" height="64" fill="none">
              <rect width="64" height="64" rx="14" fill="url(#finder-grad)" />
              <defs>
                <linearGradient id="finder-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#5AC8FA"/>
                  <stop offset="1" stopColor="#147efb"/>
                </linearGradient>
              </defs>
              <circle cx="24" cy="32" r="10" fill="white" fillOpacity="0.9"/>
              <circle cx="40" cy="32" r="10" fill="white" fillOpacity="0.6"/>
              <circle cx="24" cy="32" r="4" fill="#147efb"/>
              <circle cx="40" cy="32" r="4" fill="#5AC8FA"/>
            </svg>
            <span className="text-sm font-medium">Finder</span>
          </div>
        </div>
      );
      case "notes":      return <Notes />;
      case "safari":     return <Safari />;
      case "calculator": return <Calculator />;
      case "clock":      return <Clock />;
      case "settings":   return <Settings />;
      default: return (
        <div className="w-full h-full flex items-center justify-center opacity-40 text-sm select-none">
          No content available
        </div>
      );
    }
  };

  // ── Render ────────────────────────────────────────────────────────────
  // CSS transitions only apply when idle (not dragging, not animating)
  const canAnimateGeometry = !isDragging && !isAnimating;

  return (
    <>
      {/* ── Real window frame ─────────────────────────────────────────── */}
      <div
        ref={frameRef}
        className="absolute window-shell window-frame"
        style={{
          zIndex,
          left: x,
          top: y,
          visibility: isHidden ? "hidden" : "visible",
          pointerEvents: isHidden ? "none" : "auto",
          // Transform is applied directly via DOM during drag — style prop stays clean
          transition: canAnimateGeometry
            ? "left 220ms cubic-bezier(0.2, 0.8, 0.2, 1), top 220ms cubic-bezier(0.2, 0.8, 0.2, 1)"
            : "none",
          boxShadow: isDragging
            ? "0 30px 90px -20px rgba(0,0,0,0.5), 0 15px 40px -10px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.1)"
            : "0 20px 50px -10px rgba(0,0,0,0.3), 0 10px 20px -5px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.1)",
        }}
      >
        {/* Resize handle */}
        {!isFullscreen && !isResizeLocked && (
          <div
            onPointerDown={(e) => handlePointerDownResize(e, "both")}
            onPointerMove={handlePointerMoveResize}
            onPointerUp={handlePointerUpResize}
            onPointerCancel={handlePointerUpResize}
            className="absolute right-[-8px] bottom-[-8px] w-12 h-12 cursor-nwse-resize z-50 pointer-events-auto"
            style={{ touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}
          />
        )}

        {/* Content shell */}
        <div
          ref={contentRef}
          className="pointer-events-auto relative flex flex-col overflow-hidden macos-blur bg-white/70 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-xl shadow-lg"
          style={{
            width,
            height,
            transition: canAnimateGeometry
              ? "width 220ms cubic-bezier(0.2, 0.8, 0.2, 1), height 220ms cubic-bezier(0.2, 0.8, 0.2, 1)"
              : "none",
          }}
        >
          {!isFullscreen && (
            <div className="absolute inset-0 pointer-events-none z-30 opacity-20 bg-gradient-to-br from-white/10 via-transparent to-transparent" />
          )}

          {/* Title bar / drag handle */}
          <div
            onPointerDown={handlePointerDownDrag}
            onPointerMove={handlePointerMoveDrag}
            onPointerUp={handlePointerUpDrag}
            onPointerCancel={handlePointerUpDrag}
            onDoubleClick={toggleMaximize}
            className="relative z-20 h-10 flex items-center px-3 border-b border-black/10 dark:border-white/10 shrink-0 bg-white/45 dark:bg-black/20"
            style={{ cursor: isFullscreen ? "default" : isDragging ? "grabbing" : "grab", touchAction: "none" }}
          >
            <div className="flex gap-2">
              <button
                className="ui-button w-3 h-3 rounded-full bg-[#ff5f56] hover:brightness-90 flex items-center justify-center"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={handleClose}
                style={{ cursor: "default" }}
              />
              <button
                className="ui-button w-3 h-3 rounded-full bg-[#ffbd2e] hover:brightness-90"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => minimizeWindow(id)}
                style={{ cursor: "default" }}
              />
              <button
                className="ui-button w-3 h-3 rounded-full bg-[#27c93f] hover:brightness-90"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={toggleMaximize}
                style={{ cursor: "default" }}
              />
            </div>
            <div className="mx-auto text-sm font-medium select-none text-black/70 dark:text-white/70">
              {title}
            </div>
          </div>

          {/* App content */}
          <div
            tabIndex={0}
            className="flex-1 outline-none overflow-hidden cursor-default"
            onPointerDown={(e) => { e.stopPropagation(); focusWindow(id); }}
          >
            {renderApp()}
          </div>
        </div>
      </div>

      {/* ── Genie animation portal ────────────────────────────────────── */}
      {(animationState === "minimizing" || animationState === "restoring") &&
        genieParams.current &&
        genieRoot &&
        ReactDOM.createPortal(
          <GenieEffect
            key={`${id}-${animationState}`}
            id={id}
            type={animationState === "restoring" ? "restore" : "minimize"}
            startRect={genieParams.current.startRect}
            targetRect={genieParams.current.targetRect}
            content={genieParams.current.content}
            onComplete={handleGenieComplete}
          />,
          genieRoot
        )}

      {/* ── Maximize/Unmaximize transition portal ─────────────────────── */}
      {(animationState === "maximizing" || animationState === "unmaximizing") &&
        transitionParams.current &&
        transitionRoot &&
        ReactDOM.createPortal(
          <TransitionEffect
            key={`${id}-${animationState}`}
            sourceRect={transitionParams.current.sourceRect}
            targetRect={transitionParams.current.targetRect}
            content={transitionParams.current.content}
            onComplete={handleTransitionComplete}
          />,
          transitionRoot
        )}
    </>
  );
}

// ── Transition Effect (inlined — no CustomEvent needed) ──────────────────

import { motion } from "framer-motion";

interface TransitionEffectProps {
  sourceRect: DOMRect;
  targetRect: DOMRect;
  content: HTMLElement;
  onComplete: () => void;
}

function TransitionEffect({ sourceRect, targetRect, content, onComplete }: TransitionEffectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);

  const completeOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cloned = content.cloneNode(true) as HTMLElement;
    cloned.style.width  = "100%";
    cloned.style.height = "100%";
    container.replaceChildren(cloned);
    const id = window.setTimeout(completeOnce, 1200);
    return () => {
      window.clearTimeout(id);
      container.replaceChildren();
    };
  }, [content, completeOnce]);

  return (
    <motion.div
      ref={containerRef}
      initial={{
        x: sourceRect.left,
        y: sourceRect.top,
        width: sourceRect.width,
        height: sourceRect.height,
        borderRadius: 12,
      }}
      animate={{
        x: targetRect.left,
        y: targetRect.top,
        width: targetRect.width,
        height: targetRect.height,
        borderRadius: 12,
      }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 40, mass: 0.8 }}
      onAnimationComplete={completeOnce}
      className="absolute overflow-hidden shadow-2xl"
      style={{ originX: 0, originY: 0, willChange: "transform, width, height" }}
    />
  );
}
