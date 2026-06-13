import React, { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useCalculator } from "./useCalculator";
import { useCalculatorKeyboard } from "./useCalculatorKeyboard";
import { format } from "./engine/core";
import UnitConverter from "./UnitConverter";
import ScientificGrid from "./ScientificGrid";
import GraphCanvas from "./GraphCanvas";
import type { CalcMode } from "./types";

const CALCULATOR_MODES: Array<{ mode: CalcMode; label: string }> = [
  { mode: "basic", label: "Bas" },
  { mode: "scientific", label: "Sci" },
  { mode: "graph", label: "Grph" },
  { mode: "convert", label: "Conv" },
];

export default function CalculatorUI() {
  const {
    displayValue,
    mode,
    setMode,
    inputDigit,
    inputDecimal,
    clear,
    toggleSign,
    inputPercent,
    performOperation,
    executeImmediate,
    operator,
  } = useCalculator();

  useCalculatorKeyboard({
    inputDigit,
    inputDecimal,
    clear,
    performOperation,
    toggleSign,
    inputPercent,
  });

  const formattedDisplay = useMemo(() => {
    if (displayValue === "Error" || displayValue === "NaN") return "Error";
    if (displayValue === "-0") return "-0";
    
    // In graph mode, displayValue might be "sin(x)" or "x^2" 
    if (/[a-zA-Z\(\)]/.test(displayValue)) {
      return displayValue;
    }

    const parsed = parseFloat(displayValue);
    if (isNaN(parsed)) return displayValue;

    // Scientific Notation Clamp (Apple Parity)
    // If integer digits > 10, switch to exponential
    const absValStr = Math.abs(parsed).toString().split('.')[0];
    if (absValStr.length > 10) {
      return parsed.toExponential(6);
    }

    if (displayValue.endsWith(".")) {
      return format(parsed) + ".";
    }
    if (displayValue.includes(".")) {
      const parts = displayValue.split(".");
      return format(parseFloat(parts[0])) + "." + parts[1];
    }
    
    return format(parsed);
  }, [displayValue]);

  const Button = ({ 
    label, 
    action, 
    colorClass, 
    isWide = false 
  }: { 
    label: string, 
    action: () => void, 
    colorClass: string,
    isWide?: boolean
  }) => (
    <button
      onClick={action}
      className={`ui-button
        ${isWide ? 'col-span-2 text-left pl-[1.15rem]' : 'col-span-1'} 
        h-[3.3rem] text-[1.4rem] font-medium 
        rounded-full 
        ${colorClass}
      `}
    >
      {label}
    </button>
  );

  const topActionClass = "bg-[#a5a5a5] text-black hover:bg-[#b0b0b0]";
  const numClass = "bg-[#333333] text-white hover:bg-[#404040]";
  const opClass = "bg-[#FF9F0A] text-white hover:bg-[#ffb03a]";
  const opActiveClass = "bg-white text-[#FF9F0A]";

  return (
    <div className="w-full h-full flex flex-col bg-[#1c1c1e] text-white select-none relative">
      
      {/* ── macOS Title Bar spacing placeholder ── */}
      <div className="h-6 w-full shrink-0" />

      {/* Modes - Small overlay switch */}
      <div className="absolute top-2 right-2 flex gap-1 z-10 opacity-30 hover:opacity-100 transition-opacity duration-300">
        {CALCULATOR_MODES.map(({ mode: nextMode, label }) => (
          <button
            key={nextMode}
            onClick={() => setMode(nextMode)}
            className={`px-2 py-0.5 text-[0.65rem] rounded-full uppercase tracking-wider font-semibold relative z-10 transition-colors ${mode === nextMode ? "text-black" : "text-white"}`}
          >
            {mode === nextMode && (
              <motion.div
                layoutId="calculator-mode-indicator"
                className="absolute inset-0 bg-white rounded-full z-[-1]"
                transition={{ type: "spring", stiffness: 380, damping: 34 }}
              />
            )}
            {label}
          </button>
        ))}
      </div>

      {/* ── Display ── */}
      <div className={`flex-1 flex flex-col w-full tracking-tight ${mode === "graph" ? "px-0 pb-0 pt-0 overflow-hidden" : "justify-end items-end px-5 pb-3 pt-6"}`}>
        {mode === "graph" && (
          <div className="w-full flex-1 min-h-0">
            <GraphCanvas expression={displayValue} />
          </div>
        )}
        <div 
          className="font-light truncate w-full text-right shrink-0"
          style={{
            fontVariantNumeric: "tabular-nums",
            fontSize: formattedDisplay.length > 7 ? `${Math.max(1.5, 4.5 - (formattedDisplay.length - 7) * 0.3)}rem` : "4.5rem",
            lineHeight: 1,
            paddingRight: mode === "graph" ? "1.25rem" : "0",
            paddingBottom: mode === "graph" ? "0.5rem" : "0",
          }}
        >
          {formattedDisplay}
        </div>
      </div>

      {/* ── Controls ── */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={mode}
          layout
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          className="flex-none px-3 pb-4"
        >
        {mode === "convert" && (
          <div className="pb-2">
            <UnitConverter />
          </div>
        )}

        {(mode === "basic" || mode === "scientific" || mode === "graph") && (
          <div className="flex w-full">
            {(mode === "scientific" || mode === "graph") && (
              <ScientificGrid 
                performOperation={performOperation} 
                executeImmediate={executeImmediate}
                inputDigit={inputDigit} 
              />
            )}
            <div className="grid grid-cols-4 gap-[0.6rem] flex-1">
              {/* Row 1 */}
              <Button label={displayValue === "0" ? "AC" : "C"} action={clear} colorClass={topActionClass} />
              <Button label="+/-" action={toggleSign} colorClass={topActionClass} />
              <Button label="%" action={inputPercent} colorClass={topActionClass} />
              <Button label="÷" action={() => performOperation("/")} colorClass={operator === "/" ? opActiveClass : opClass} />

              {/* Row 2 */}
              <Button label="7" action={() => inputDigit("7")} colorClass={numClass} />
              <Button label="8" action={() => inputDigit("8")} colorClass={numClass} />
              <Button label="9" action={() => inputDigit("9")} colorClass={numClass} />
              <Button label="×" action={() => performOperation("*")} colorClass={operator === "*" ? opActiveClass : opClass} />

              {/* Row 3 */}
              <Button label="4" action={() => inputDigit("4")} colorClass={numClass} />
              <Button label="5" action={() => inputDigit("5")} colorClass={numClass} />
              <Button label="6" action={() => inputDigit("6")} colorClass={numClass} />
              <Button label="−" action={() => performOperation("-")} colorClass={operator === "-" ? opActiveClass : opClass} />

              {/* Row 4 */}
              <Button label="1" action={() => inputDigit("1")} colorClass={numClass} />
              <Button label="2" action={() => inputDigit("2")} colorClass={numClass} />
              <Button label="3" action={() => inputDigit("3")} colorClass={numClass} />
              <Button label="+" action={() => performOperation("+")} colorClass={operator === "+" ? opActiveClass : opClass} />

              {/* Row 5 */}
              <Button label="0" action={() => inputDigit("0")} colorClass={numClass} isWide />
              <Button label="." action={inputDecimal} colorClass={numClass} />
              <Button label="=" action={() => performOperation("=")} colorClass={opClass} />
            </div>
          </div>
        )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
