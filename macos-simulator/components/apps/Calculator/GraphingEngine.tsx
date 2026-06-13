import React, { useRef, useEffect } from "react";
import { evaluateExpression } from "./CalculatorCore";

type Props = {
  expression: string;
};

export default function GraphingEngine({ expression }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d")!;
    const W = canvas.width = canvas.offsetWidth;
    const H = canvas.height = canvas.offsetHeight;

    ctx.clearRect(0, 0, W, H);

    // Axes
    ctx.strokeStyle = "#888";
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();

    ctx.strokeStyle = "#00d4ff";
    ctx.beginPath();

    for (let px = 0; px < W; px++) {
      const x = (px - W / 2) / 40;
      const expr = expression.replace(/x/g, `(${x})`);
      const yVal = evaluateExpression(expr);

      if (yVal === "Error") continue;

      const y = parseFloat(yVal);
      const py = H / 2 - y * 40;

      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }

    ctx.stroke();
  }, [expression]);

  return (
    <canvas className="w-full h-full rounded-xl bg-black/80" ref={canvasRef} />
  );
}