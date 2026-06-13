import React, { useRef, useEffect, useState, useCallback } from "react";
import { generateGraphPoints } from "./engine/graph";
import { checkFrameBudget } from "../../../hooks/useFrameBudget";

type Props = {
  expression: string;
};

type GraphBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

const DEFAULT_BOUNDS: GraphBounds = {
  minX: -10,
  maxX: 10,
  minY: -10,
  maxY: 10,
};

const MIN_SAMPLES = 240;
const MAX_SAMPLES = 900;

export default function GraphCanvas({ expression }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderRafRef = useRef<number | null>(null);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const boundsRef = useRef<GraphBounds>(DEFAULT_BOUNDS);

  const [bounds, setBounds] = useState<GraphBounds>(DEFAULT_BOUNDS);
  const [isPanning, setIsPanning] = useState(false);

  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    checkFrameBudget();

    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width <= 0 || height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const { minX, maxX, minY, maxY } = boundsRef.current;

    const scaleX = width / (maxX - minX);
    const scaleY = height / (maxY - minY);

    const toScreenX = (x: number) => (x - minX) * scaleX;
    const toScreenY = (y: number) => height - (y - minY) * scaleY;

    const rangeX = maxX - minX;
    let stepX = Math.pow(10, Math.floor(Math.log10(rangeX / 5)));
    if (rangeX / stepX > 10) stepX *= 2;

    const rangeY = maxY - minY;
    let stepY = Math.pow(10, Math.floor(Math.log10(rangeY / 5)));
    if (rangeY / stepY > 10) stepY *= 2;

    ctx.strokeStyle = "rgba(150, 150, 150, 0.08)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();

    const startX = Math.floor(minX / stepX) * stepX;
    for (let i = startX; i <= maxX; i += stepX) {
      const sx = toScreenX(i);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }

    const startY = Math.floor(minY / stepY) * stepY;
    for (let i = startY; i <= maxY; i += stepY) {
      const sy = toScreenY(i);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(120, 120, 120, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const zeroY = toScreenY(0);
    ctx.moveTo(0, zeroY);
    ctx.lineTo(width, zeroY);
    const zeroX = toScreenX(0);
    ctx.moveTo(zeroX, 0);
    ctx.lineTo(zeroX, height);
    ctx.stroke();

    ctx.fillStyle = "rgba(150, 150, 150, 0.6)";
    ctx.font = "10px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    for (let i = startX; i <= maxX; i += stepX) {
      if (Math.abs(i) < 1e-10) continue;
      const sx = toScreenX(i);
      ctx.fillText(
        Number(i.toPrecision(4)).toString(),
        sx + 4,
        Math.min(Math.max(zeroY + 4, 4), height - 16)
      );
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    for (let i = startY; i <= maxY; i += stepY) {
      if (Math.abs(i) < 1e-10) continue;
      const sy = toScreenY(i);
      ctx.fillText(
        Number(i.toPrecision(4)).toString(),
        Math.min(Math.max(zeroX - 4, 20), width - 4),
        sy
      );
    }

    const samples = Math.min(
      MAX_SAMPLES,
      Math.max(MIN_SAMPLES, Math.floor(width))
    );
    const { points, error } = generateGraphPoints(expression, {
      minX,
      maxX,
      samples,
    });

    if (error || points.length === 0) return;

    // ── Plot Line with Glow ──
    ctx.strokeStyle = "#FF9F0A";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(255, 159, 10, 0.3)";
    ctx.shadowBlur = 4;
    ctx.beginPath();

    let isDrawing = false;

    for (const point of points) {
      if (Number.isNaN(point.y)) {
        isDrawing = false;
        continue;
      }

      const sx = toScreenX(point.x);
      const sy = toScreenY(point.y);

      if (!isDrawing) {
        ctx.moveTo(sx, sy);
        isDrawing = true;
      } else {
        ctx.lineTo(sx, sy);
      }
    }

    ctx.stroke();
  }, [expression]);

  const scheduleRender = useCallback(() => {
    if (renderRafRef.current !== null) return;

    renderRafRef.current = requestAnimationFrame(() => {
      renderRafRef.current = null;
      drawGraph();
    });
  }, [drawGraph]);

  const resetBounds = useCallback(() => {
    boundsRef.current = DEFAULT_BOUNDS;
    setBounds(DEFAULT_BOUNDS);
    scheduleRender();
  }, [scheduleRender]);

  const isModified =
    bounds.minX !== DEFAULT_BOUNDS.minX ||
    bounds.maxX !== DEFAULT_BOUNDS.maxX ||
    bounds.minY !== DEFAULT_BOUNDS.minY ||
    bounds.maxY !== DEFAULT_BOUNDS.maxY;

  useEffect(() => {
    boundsRef.current = bounds;
    scheduleRender();
  }, [bounds, scheduleRender]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver(() => scheduleRender());
    resizeObserver.observe(canvas);
    scheduleRender();

    return () => {
      resizeObserver.disconnect();
      if (renderRafRef.current !== null) {
        cancelAnimationFrame(renderRafRef.current);
        renderRafRef.current = null;
      }
    };
  }, [scheduleRender]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const current = boundsRef.current;
      const width = current.maxX - current.minX;
      const height = current.maxY - current.minY;

      const mathX = current.minX + (mouseX / rect.width) * width;
      const mathY = current.maxY - (mouseY / rect.height) * height;

      const newWidth = width * zoomFactor;
      const newHeight = height * zoomFactor;

      const newMinX = mathX - (mouseX / rect.width) * newWidth;
      const newMaxX = newMinX + newWidth;

      const newMaxY = mathY + (mouseY / rect.height) * newHeight;
      const newMinY = newMaxY - newHeight;

      const nextBounds = {
        minX: newMinX,
        maxX: newMaxX,
        minY: newMinY,
        maxY: newMaxY,
      };

      boundsRef.current = nextBounds;
      scheduleRender();
    };

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      setIsPanning(true);
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return;

      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      const rect = canvas.getBoundingClientRect();
      const current = boundsRef.current;

      const mathDx = (dx / rect.width) * (current.maxX - current.minX);
      const mathDy = (dy / rect.height) * (current.maxY - current.minY);

      boundsRef.current = {
        minX: current.minX - mathDx,
        maxX: current.maxX - mathDx,
        minY: current.minY + mathDy,
        maxY: current.maxY + mathDy,
      };

      scheduleRender();
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }

      setIsPanning(false);
      setBounds(boundsRef.current);
      scheduleRender();
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerEnd);
    canvas.addEventListener("pointercancel", onPointerEnd);

    return () => {
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
    };
  }, [scheduleRender]);

  return (
    <div className="relative w-full h-full min-h-[220px] bg-white dark:bg-[#1E1E1E] rounded-xl overflow-hidden border border-black/10 dark:border-white/10 shadow-inner group">
      <canvas
        ref={canvasRef}
        className={`w-full h-full ${isPanning ? "cursor-grabbing" : "cursor-grab"}`}
      />

      {isModified && (
        <button
          onClick={resetBounds}
          className="absolute bottom-3 right-3 bg-white/80 dark:bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-medium text-black dark:text-white border border-black/10 dark:border-white/10 shadow-sm hover:scale-105 active:scale-95 transition-all opacity-0 group-hover:opacity-100"
        >
          Reset View
        </button>
      )}
    </div>
  );
}
