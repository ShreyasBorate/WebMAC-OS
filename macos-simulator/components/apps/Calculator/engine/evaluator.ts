import { evaluate } from "mathjs";

export function safeEvaluate(expr: string): number | null {
  try {
    const result = evaluate(expr);

    if (typeof result !== "number" || !isFinite(result)) {
      return null;
    }

    return parseFloat(result.toFixed(12));
  } catch {
    return null;
  }
}
