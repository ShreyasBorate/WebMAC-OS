"use client";

import React, { useRef, useEffect } from "react";
import type { DockIconBounds } from "../../utils/windowGeometry";

interface GenieEffectProps {
  id: string;
  type: "minimize" | "restore";
  startRect: DOMRect;
  targetRect: DockIconBounds;
  content: HTMLElement;
  onComplete: () => void;
}

const SLICE_COUNT = 32;

// Logarithmic distribution: denser in the middle
function getSliceBoundaries(numSlices: number) {
  const boundaries: number[] = [];
  for (let i = 0; i <= numSlices; i++) {
    const t = i / numSlices;
    let y = 0;
    if (t < 0.2) y = (t / 0.2) * 0.35;
    else if (t < 0.8) y = 0.35 + ((t - 0.2) / 0.6) * 0.45;
    else y = 0.8 + ((t - 0.8) / 0.2) * 0.2;
    boundaries.push(y);
  }
  return boundaries;
}

const sliceBoundaries = getSliceBoundaries(SLICE_COUNT);

export default function GenieEffect({
  id,
  type,
  startRect,
  targetRect,
  content,
  onComplete,
}: GenieEffectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const slicesRef = useRef<HTMLDivElement[]>([]);
  const pathRef = useRef<SVGPathElement>(null);
  const onCompleteRef = useRef(onComplete);

  console.log(`[GENIE MOUNT LOG] GenieEffect component rendered/mounted for: ${id}, type=${type}`);
  console.log(`[GENIE GEOMETRY LOG] type=${type}, startRect:`, startRect ? { left: startRect.left, top: startRect.top, width: startRect.width, height: startRect.height } : 'null');
  console.log(`[GENIE GEOMETRY LOG] type=${type}, targetRect:`, targetRect);

  // GEOMETRY AUDIT - rule #4
  const startRectValid = startRect && 
                         startRect.width > 0 && 
                         startRect.height > 0 && 
                         Number.isFinite(startRect.left) && 
                         Number.isFinite(startRect.top);
  const targetRectValid = targetRect && 
                          Number.isFinite(targetRect.centerX) && 
                          Number.isFinite(targetRect.centerY) && 
                          targetRect.centerX > 0 && 
                          targetRect.centerY > 0;

  if (!startRectValid) {
    console.error(`[GENIE GEOMETRY AUDIT FAIL] startRect is invalid or has 0/NaN/undefined values:`, {
      width: startRect?.width,
      height: startRect?.height,
      left: startRect?.left,
      top: startRect?.top
    });
  } else {
    console.log(`[GENIE GEOMETRY AUDIT PASS] startRect is fully valid.`);
  }

  if (!targetRectValid) {
    console.error(`[GENIE GEOMETRY AUDIT FAIL] targetRect is invalid or has 0/NaN/undefined values:`, targetRect);
  } else {
    console.log(`[GENIE GEOMETRY AUDIT PASS] targetRect is fully valid.`);
  }

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!containerRef.current) {
      console.warn(`[GENIE MOUNT LOG] containerRef.current is missing on useEffect trigger!`);
      return;
    }
    const container = containerRef.current;
    let completed = false;
    let frameId: number | null = null;
    let timeoutId: number | null = null;

    console.log(`[GENIE MOUNT LOG] useEffect running. Setting up Genie SVG/slices.`);

    const completeOnce = () => {
      console.log(`[GENIE ANIMATION LOG] completeOnce() called. completed=${completed}`);
      if (completed) return;
      completed = true;

      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }

      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }

      console.log(`[GENIE ANIMATION LOG] Clearing visual clones. Container count before: ${container.children.length}`);
      container.replaceChildren();
      console.log(`[GENIE ANIMATION LOG] Firing onComplete callback to Window.`);
      onCompleteRef.current();
    };
    
    // Clear any previous execution
    container.replaceChildren();
    
    // 1. Create SVG for clipPath
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.style.position = "absolute";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.pointerEvents = "none";
    
    const defs = document.createElementNS(svgNS, "defs");
    const clipPath = document.createElementNS(svgNS, "clipPath");
    clipPath.id = `genie-clip-${id}`;
    // Use clipPathUnits userSpaceOnUse (default)
    
    const path = document.createElementNS(svgNS, "path");
    pathRef.current = path;
    
    clipPath.appendChild(path);
    defs.appendChild(clipPath);
    svg.appendChild(defs);
    container.appendChild(svg);
    
    // 2. Create Slices Wrapper
    slicesRef.current = [];
    const slicesWrapper = document.createElement("div");
    slicesWrapper.style.position = "absolute";
    slicesWrapper.style.top = "0";
    slicesWrapper.style.left = "0";
    slicesWrapper.style.width = "100%";
    slicesWrapper.style.height = "100%";
    slicesWrapper.style.pointerEvents = "none";
    slicesWrapper.style.clipPath = `url(#genie-clip-${id})`;
    slicesWrapper.style.setProperty("-webkit-clip-path", `url(#genie-clip-${id})`);
    slicesWrapper.style.transformStyle = "preserve-3d";
    slicesWrapper.style.transform = "translateZ(0)";
    
    const sw = startRect.width;
    const sh = startRect.height;

    console.log(`[GENIE CLONE AUDIT] startRect size check: sw=${sw}, sh=${sh}`);

    if (sw <= 0 || sh <= 0 || !Number.isFinite(targetRect.centerX) || !Number.isFinite(targetRect.centerY)) {
      console.error(`[GENIE CLONE AUDIT FAIL] Bailing early because geometry is invalid.`);
      completeOnce();
      return;
    }
    
    console.log(`[GENIE CLONE AUDIT PASS] Geometry checks passed. Generating ${SLICE_COUNT} slices.`);
    
    for (let i = 0; i < SLICE_COUNT; i++) {
      const topPerc = sliceBoundaries[i];
      const bottomPerc = sliceBoundaries[i + 1];
      const origSliceHeight = (bottomPerc - topPerc) * sh;
      
      const sliceEl = document.createElement("div");
      sliceEl.style.position = "absolute";
      sliceEl.style.left = "0";
      sliceEl.style.top = "0";
      sliceEl.style.width = `${sw}px`;
      sliceEl.style.height = `${origSliceHeight + 1}px`; // Fix subpixel seams
      sliceEl.style.overflow = "hidden";
      sliceEl.style.transformOrigin = "0 0";
      sliceEl.style.willChange = "transform";
      sliceEl.style.backfaceVisibility = "hidden";
      sliceEl.style.transformStyle = "preserve-3d";
      
      const clone = content.cloneNode(true) as HTMLElement;
      clone.style.position = "absolute";
      clone.style.left = "0px";
      clone.style.top = `-${topPerc * sh}px`;
      clone.style.width = `${sw}px`;
      clone.style.height = `${sh}px`;
      clone.style.transform = "none";
      clone.style.opacity = "1";
      clone.style.visibility = "visible";
      clone.style.filter = "none";
      clone.style.boxShadow = "none";
      clone.style.pointerEvents = "none";
      clone.style.transformStyle = "preserve-3d";
      clone.style.backfaceVisibility = "hidden";
      clone.style.transform = "translateZ(0)";
      
      // Safety: pause any cloned videos
      clone.querySelectorAll("video").forEach((v) => v.pause());
      
      sliceEl.appendChild(clone);
      slicesWrapper.appendChild(sliceEl);
      slicesRef.current.push(sliceEl);
    }
    
    container.appendChild(slicesWrapper);
    
    // 3. Animation Logic
    const sx = startRect.left;
    const sy = startRect.top;
    const winCenterX = sx + sw / 2;
    const winCenterY = sy + sh / 2;
    
    const dw = targetRect.width || 48;
    const dx = targetRect.centerX;
    const dockY = targetRect.centerY - 6;
    
    const distance = Math.hypot(dx - winCenterX, dockY - winCenterY);
    // Dynamic duration based on distance
    const duration = Math.max(320, Math.min(620, 320 + distance * 0.12));
    
    const isMinimize = type === "minimize";
    
    let startTime = performance.now();
    
    // Slight intro delay for restore
    const delay = isMinimize ? 0 : 50;
    startTime += delay;
    timeoutId = window.setTimeout(completeOnce, duration + delay + 350);
    
    const animate = (now: number) => {
      if (now < startTime) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      
      const elapsed = now - startTime;
      let globalT = elapsed / duration;
      if (globalT > 1) globalT = 1;
      
      const t = globalT;
      
      let currentTopY = 0, currentBottomY = 0;
      let topW = 0, bottomW = 0;
      let topCenterX = 0, bottomCenterX = 0;
      let compressionCurve = 2.5;
      
      if (isMinimize) {
        const throatY = dockY - 18;
        
        // Top edge resists movement strongly
        currentTopY = sy + (throatY - sy) * Math.pow(t, 4);
        // Bottom edge sucked early
        currentBottomY = sy + sh + (throatY - (sy + sh)) * Math.pow(t, 0.4);
        
        // Final Snap Phase (last 15% accelerates dramatically into the icon)
        if (t > 0.85) {
          const snapT = (t - 0.85) / 0.15;
          const snapEase = Math.pow(snapT, 3);
          currentTopY += (dockY - currentTopY) * snapEase;
          currentBottomY += (dockY - currentBottomY) * snapEase;
        }

        // Width funneling
        topW = sw + (dw - sw) * Math.pow(t, 1.8);
        bottomW = sw + (dw - sw) * Math.pow(t, 0.8);
        
        // Center funneling (target bias)
        topCenterX = winCenterX + (dx - winCenterX) * Math.pow(t, 1.8);
        bottomCenterX = winCenterX + (dx - winCenterX) * Math.pow(t, 0.8);
        
        // Funnel curvature (hourglass tension)
        compressionCurve = 2.5;
      } else {
        // Restore: explosive material expansion
        const easeOutQuart = 1 - Math.pow(1 - t, 4);
        const easeOutExpo = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        
        const easeOutElastic = (x: number): number => {
          if (x === 0) return 0;
          if (x === 1) return 1;
          return Math.pow(2, -8 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
        };
        
        const widthEase = t > 0.99 ? 1 : easeOutElastic(t);
        const throatY = dockY - 18;

        currentTopY = throatY + (sy - throatY) * easeOutQuart;
        currentBottomY = dockY + ((sy + sh) - dockY) * easeOutExpo;
        
        topW = dw + (sw - dw) * widthEase;
        bottomW = dw + (sw - dw) * easeOutQuart;
        
        topCenterX = dx + (winCenterX - dx) * widthEase;
        bottomCenterX = dx + (winCenterX - dx) * easeOutQuart;
        
        // Relaxing the spline curve as it expands
        compressionCurve = 1.0 + (1 - t) * 1.5;
      }
      
      const currentHeight = currentBottomY - currentTopY;
      
      const pathLeft: [number, number][] = [];
      const pathRight: [number, number][] = [];
      
      // Evaluate top point exactly
      pathLeft.push([topCenterX - topW / 2, currentTopY]);
      pathRight.push([topCenterX + topW / 2, currentTopY]);
      
      const flowT = isMinimize ? t : 1 - t;
      
      for (let i = 0; i < SLICE_COUNT; i++) {
        const origYTop = sliceBoundaries[i];
        const origYBottom = sliceBoundaries[i + 1];
        
        // Vertical spatial bias: Middle slices pinch harder
        const vTop = Math.pow(origYTop, 1.0 + flowT * 1.5);
        const vBottom = Math.pow(origYBottom, 1.0 + flowT * 1.5);
        
        const mappedYTop = currentTopY + currentHeight * vTop;
        const mappedYBottom = currentTopY + currentHeight * vBottom;
        const mappedSliceHeight = mappedYBottom - mappedYTop;
        
        // Funnel factor at the center of this slice
        const vMid = (vTop + vBottom) / 2;
        const funnelFactor = Math.pow(vMid, compressionCurve);
        
        const currentW = topW + (bottomW - topW) * funnelFactor;
        const currentCenterX = topCenterX + (bottomCenterX - topCenterX) * funnelFactor;
        
        const leftX = currentCenterX - currentW / 2;
        
        // Points for SVG path at the bottom of the slice
        const bottomFunnelFactor = Math.pow(vBottom, compressionCurve);
        const bottomW_slice = topW + (bottomW - topW) * bottomFunnelFactor;
        const bottomCenterX_slice = topCenterX + (bottomCenterX - topCenterX) * bottomFunnelFactor;
        
        pathLeft.push([bottomCenterX_slice - bottomW_slice / 2, mappedYBottom]);
        pathRight.push([bottomCenterX_slice + bottomW_slice / 2, mappedYBottom]);
        
        if (slicesRef.current[i]) {
          const slice = slicesRef.current[i];
          const origSliceHeight = (origYBottom - origYTop) * sh;
          
          // Prevent zero scale
          const scaleY = Math.max(0.001, mappedSliceHeight / origSliceHeight);
          const scaleX = Math.max(0.001, currentW / sw);
          
          // Apply affine transform to simulate mesh deformation
          slice.style.transform = `translate3d(${leftX}px, ${mappedYTop}px, 0) scale(${scaleX}, ${scaleY})`;
          
          // Fade handling at extreme ends to avoid artifacts
          if (isMinimize && t > 0.95) {
             const fadeOut = Math.max(0, (1 - t) / 0.05);
             slice.style.opacity = fadeOut.toString();
          } else if (!isMinimize && t < 0.05) {
             const fadeIn = Math.min(1, t / 0.05);
             slice.style.opacity = fadeIn.toString();
          } else {
             slice.style.opacity = "1";
          }
        }
      }
      
      // Update SVG Clip Path
      if (pathRef.current) {
        let d = `M ${pathLeft[0][0]},${pathLeft[0][1]}`;
        for (let i = 1; i < pathLeft.length; i++) {
          d += ` L ${pathLeft[i][0]},${pathLeft[i][1]}`;
        }
        for (let i = pathRight.length - 1; i >= 0; i--) {
          d += ` L ${pathRight[i][0]},${pathRight[i][1]}`;
        }
        d += " Z";
        pathRef.current.setAttribute("d", d);
      }
      
      if (globalT < 1) {
        frameId = requestAnimationFrame(animate);
      } else {
        console.log(`[GENIE ANIMATION LOG] animation globalT >= 1 reached. Triggering completeOnce().`);
        completeOnce();
      }
    };
    
    console.log(`[GENIE ANIMATION LOG] Starting requestAnimationFrame loop.`);
    frameId = requestAnimationFrame(animate);
    return () => {
      console.log(`[GENIE UNMOUNT LOG] useEffect cleanup/unmount triggered for: ${id}. completed=${completed}`);
      if (frameId !== null) {
        console.log(`[GENIE UNMOUNT LOG] cancelling active frameId: ${frameId}`);
        cancelAnimationFrame(frameId);
      }
      if (timeoutId !== null) {
        console.log(`[GENIE UNMOUNT LOG] clearing backup timeoutId: ${timeoutId}`);
        window.clearTimeout(timeoutId);
      }
      console.log(`[GENIE UNMOUNT LOG] clearing container children`);
      container.replaceChildren();

      if (!completed) {
        console.warn(`[GENIE UNMOUNT LOG] useEffect cleaned up BEFORE animation completed naturally. Firing onComplete back to Window to prevent deadlocks.`);
        completed = true;
        onCompleteRef.current();
      }
    };
  }, [id, type, startRect, targetRect, content]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-[10000]"
    />
  );
}
