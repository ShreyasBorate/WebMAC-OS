import { normalizeExpression } from "./parser";
import { evaluateExpression } from "./core";

export type GraphPoint = { x: number; y: number };

export function generateGraphPoints(
  expression: string,
  options?: {
    minX?: number;
    maxX?: number;
    samples?: number;
  }
): {
  points: GraphPoint[];
  error?: string;
} {
  const minX = options?.minX ?? -10;
  const maxX = options?.maxX ?? 10;
  const samples = options?.samples ?? 200;

  if (samples <= 0 || maxX <= minX) {
    return { points: [], error: "Invalid graph bounds" };
  }

  const normalized = normalizeExpression(expression);
  const step = (maxX - minX) / samples;
  const points: GraphPoint[] = [];

  for (let i = 0; i <= samples; i++) {
    const xVal = minX + i * step;
    
    // Inject variable: replace word-boundary 'x' with the (value)
    const exprWithX = normalized.replace(/\bx\b/g, `(${xVal})`);

    const result = evaluateExpression(exprWithX, "scientific");

    if (result.error) {
      continue; // Skip errors
    }

    const yVal = typeof result.value === "string" ? parseFloat(result.value) : result.value;

    if (!isNaN(yVal) && isFinite(yVal)) {
      const MAX_DELTA = 1e3;
      if (points.length > 0) {
        const prev = points[points.length - 1];
        if (Math.abs(prev.y - yVal) > MAX_DELTA) {
          // Push a NaN point so the renderer knows to break the line
          points.push({ x: xVal, y: NaN });
          continue; 
        }
      }
      points.push({ x: xVal, y: yVal });
    }
  }

  return { points };
}
