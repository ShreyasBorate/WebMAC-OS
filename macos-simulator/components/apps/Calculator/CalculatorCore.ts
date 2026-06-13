import { evaluate, create, all } from "mathjs";

const math = create(all, {
  number: "number",
  precision: 64,
});

export function normalizeExpression(expr: string): string {
  return expr
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/π/g, "pi")
    .replace(/√\(/g, "sqrt(")
    .replace(/∛\(/g, "cbrt(");
}

export function evaluateExpression(expr: string): string {
  if (!expr) return "0";

  try {
    const normalized = normalizeExpression(expr);
    const result = math.evaluate(normalized);

    if (typeof result === "number") {
      if (!isFinite(result)) return "Error";
      return parseFloat(result.toPrecision(12)).toString();
    }

    return result.toString();
  } catch {
    return "Error";
  }
}