import { safeEvaluate } from "./evaluator";
import { normalizeExpression } from "./parser";
import { CalcMode, CalcResult } from "../types";

export function evaluateExpression(input: string, mode: CalcMode = "basic"): CalcResult {
  const normalized = normalizeExpression(input);

  switch (mode) {
    case "basic":
    case "scientific":
      return evaluateStandard(normalized);

    case "graph":
      // To be implemented fully, fallback for now
      return evaluateStandard(normalized);

    case "convert":
      // To be implemented fully, fallback for now
      return evaluateStandard(normalized);

    default:
      return {
        value: "Error",
        formatted: "Error",
        error: "Invalid Mode"
      };
  }
}

function evaluateStandard(normalized: string): CalcResult {
  const value = safeEvaluate(normalized);

  if (value === null) {
    return {
      value: "Error",
      formatted: "Error",
      error: "Invalid Expression"
    };
  }

  return {
    value,
    formatted: format(value)
  };
}

export function format(val: number): string {
  if (Math.abs(val) > 1e10) return val.toExponential(6);

  return val.toLocaleString("en-US", {
    maximumFractionDigits: 10
  });
}
