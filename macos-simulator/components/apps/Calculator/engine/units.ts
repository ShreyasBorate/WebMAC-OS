import { format } from "./core";

export function convertUnit(
  value: number,
  from: string,
  to: string
): {
  value: number;
  formatted: string;
  error?: string;
} {
  const UNIT_MAP: Record<string, string> = {
    m: "m", meter: "m", meters: "m",
    cm: "cm", centimeter: "cm", centimeters: "cm",
    km: "km", kilometer: "km", kilometers: "km",
    mm: "mm", millimeter: "mm", millimeters: "mm",
    inch: "inch", inches: "inch",
    ft: "ft", foot: "ft", feet: "ft",
    kg: "kg", kilogram: "kg", kilograms: "kg",
    g: "g", gram: "g", grams: "g",
    lb: "lb", pound: "lb", pounds: "lb",
    c: "C", celsius: "C",
    f: "F", fahrenheit: "F",
    k: "K", kelvin: "K"
  };

  const normFrom = UNIT_MAP[from.toLowerCase()];
  const normTo = UNIT_MAP[to.toLowerCase()];

  if (!normFrom || !normTo) {
    return {
      value: 0,
      formatted: "Error",
      error: "Unsupported unit conversion",
    };
  }

  if (normFrom === normTo) {
    return { value, formatted: format(value) };
  }

  // Domain: Length (base: m)
  const lengthToMeters: Record<string, number> = {
    m: 1,
    km: 1000,
    cm: 0.01,
    mm: 0.001,
    inch: 0.0254,
    ft: 0.3048,
  };

  if (lengthToMeters[normFrom] && lengthToMeters[normTo]) {
    const inMeters = value * lengthToMeters[normFrom];
    const target = inMeters / lengthToMeters[normTo];
    return { value: target, formatted: format(target) };
  }

  // Domain: Weight (base: kg)
  const weightToKg: Record<string, number> = {
    kg: 1,
    g: 0.001,
    lb: 0.45359237,
  };

  if (weightToKg[normFrom] && weightToKg[normTo]) {
    const inKg = value * weightToKg[normFrom];
    const target = inKg / weightToKg[normTo];
    return { value: target, formatted: format(target) };
  }

  // Domain: Temperature (Non-linear)
  const temps = ["C", "F", "K"];
  if (temps.includes(normFrom) && temps.includes(normTo)) {
    let inCelsius = value;

    if (normFrom === "F") inCelsius = (value - 32) * (5 / 9);
    if (normFrom === "K") inCelsius = value - 273.15;

    let target = inCelsius;
    if (normTo === "F") target = inCelsius * (9 / 5) + 32;
    if (normTo === "K") target = inCelsius + 273.15;

    return { value: target, formatted: format(target) };
  }

  // Mismatched or unsupported domains
  return {
    value: 0,
    formatted: "Error",
    error: "Unsupported unit conversion",
  };
}
