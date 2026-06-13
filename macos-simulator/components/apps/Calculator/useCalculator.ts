import { useState, useCallback, useEffect } from "react";
import { evaluateExpression } from "./engine/core";
import { CalcMode } from "./types";
import { useWindowStore } from "../../../store/useWindowStore";

export function useCalculator() {
  const [displayValue, setDisplayValue] = useState("0");
  const [previousValue, setPreviousValue] = useState<string | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForNewValue, setWaitingForNewValue] = useState(false);
  
  const mode = useWindowStore(s => s.calcMode);
  const setStoreCalcMode = useWindowStore(s => s.setCalcMode);
  const calculatorValue = useWindowStore(s => s.calculatorValue);
  const setCalculatorValue = useWindowStore(s => s.setCalculatorValue);

  // Sync injected state (from Spotlight)
  useEffect(() => {
    if (calculatorValue !== null) {
      setDisplayValue(calculatorValue);
      setPreviousValue(null);
      setOperator(null);
      setWaitingForNewValue(true);
      setCalculatorValue(null); // Consume it
    }
  }, [calculatorValue, setCalculatorValue]);

  const setMode = useCallback((next: CalcMode) => {
    setStoreCalcMode(next);
    // Reset transient state ONLY where needed
    setWaitingForNewValue(true);
  }, [setStoreCalcMode]);

  const inputDigit = useCallback((digit: string) => {
    if (waitingForNewValue) {
      setDisplayValue(digit);
      setWaitingForNewValue(false);
    } else {
      // Clean leading zeros
      if (displayValue === "0") {
        setDisplayValue(digit);
      } else {
        // Enforce max 9 digits while typing (Apple parity)
        const digitCount = displayValue.replace(/[^0-9]/g, "").length;
        if (digitCount < 9) {
          setDisplayValue(displayValue + digit);
        }
      }
    }
  }, [displayValue, waitingForNewValue]);

  const inputDecimal = useCallback(() => {
    if (waitingForNewValue) {
      setDisplayValue("0.");
      setWaitingForNewValue(false);
      return;
    }
    if (!displayValue.includes(".")) {
      setDisplayValue(displayValue + ".");
    }
  }, [displayValue, waitingForNewValue]);

  const clear = useCallback(() => {
    setDisplayValue("0");
    setPreviousValue(null);
    setOperator(null);
    setWaitingForNewValue(false);
  }, []);

  const toggleSign = useCallback(() => {
    setDisplayValue((prev) => {
      const num = parseFloat(prev);
      if (isNaN(num)) return prev;
      return String(num * -1);
    });
  }, []);

  const inputPercent = useCallback(() => {
    setDisplayValue((prev) => {
      const num = parseFloat(prev);
      if (isNaN(num)) return prev;
      return String(num / 100);
    });
  }, []);

  const performOperation = useCallback((nextOperator: string) => {
    const inputValue = parseFloat(displayValue);

    if (operator && waitingForNewValue) {
      setOperator(nextOperator);
      return;
    }

    if (previousValue == null) {
      setPreviousValue(displayValue);
    } else if (operator) {
      const prev = parseFloat(previousValue);
      let nextVal = 0;
      let hasError = false;

      if (mode === "basic") {
        // Strict manual sequential logic
        switch (operator) {
          case "+": nextVal = prev + inputValue; break;
          case "-": nextVal = prev - inputValue; break;
          case "*": nextVal = prev * inputValue; break;
          case "/": 
            if (inputValue === 0) hasError = true;
            else nextVal = prev / inputValue; 
            break;
          default: nextVal = inputValue;
        }
      } else {
        // Defer to engine for scientific where complex strings might be passed
        const currentValue = previousValue || "0";
        const result = evaluateExpression(`${currentValue} ${operator} ${inputValue}`, mode);
        if (result.error) hasError = true;
        else nextVal = typeof result.value === "string" ? parseFloat(result.value) : Number(result.value);
      }
      
      if (hasError || isNaN(nextVal) || !isFinite(nextVal)) {
        setDisplayValue("Error");
        setPreviousValue(null);
        setOperator(null);
        setWaitingForNewValue(false);
        return;
      }
      
      setDisplayValue(String(nextVal));
      setPreviousValue(String(nextVal));
    }

    setWaitingForNewValue(true);
    setOperator(nextOperator);
  }, [displayValue, operator, previousValue, waitingForNewValue, mode]);

  const executeImmediate = useCallback((func: string) => {
     let expr = "";
     if (func.endsWith("(")) {
        expr = `${func}${displayValue})`;
     } else if (func.startsWith("^")) {
        expr = `${displayValue}${func}`;
     } else if (func === "!") {
        expr = `${displayValue}!`;
     } else if (func === "1/") {
        expr = `1/(${displayValue})`;
     } else if (func === "e^") {
        expr = `e^(${displayValue})`;
     } else if (func === "10^") {
        expr = `10^(${displayValue})`;
     } else {
        expr = `${displayValue}${func}`;
     }

     const result = evaluateExpression(expr, mode);
     
     if (result.error) {
         setDisplayValue("Error");
         setPreviousValue(null);
         setOperator(null);
         setWaitingForNewValue(true);
     } else {
         setDisplayValue(String(result.value));
         setWaitingForNewValue(true);
     }
  }, [displayValue, mode]);

  return {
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
    operator
  };
}