import { useCallback } from "react";
import { useKeyboardManager } from "../../../hooks/useKeyboardManager";

type KeyboardHandlers = {
  inputDigit: (digit: string) => void;
  inputDecimal: () => void;
  clear: () => void;
  performOperation: (operator: string) => void;
  toggleSign: () => void;
  inputPercent: () => void;
};

export function useCalculatorKeyboard({
  inputDigit,
  inputDecimal,
  clear,
  performOperation,
}: KeyboardHandlers) {

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Arbitrator already guaranteed we are focused and Spotlight is closed.
    const key = e.key;

    if (/[0-9]/.test(key)) {
      e.preventDefault();
      inputDigit(key);
    } else if (key === ".") {
      e.preventDefault();
      inputDecimal();
    } else if (key === "Escape" || key === "Backspace") {
      e.preventDefault();
      clear(); 
    } else if (key === "=" || key === "Enter") {
      e.preventDefault();
      performOperation("=");
    } else if (key === "+") {
      e.preventDefault();
      performOperation("+");
    } else if (key === "-") {
      e.preventDefault();
      performOperation("-");
    } else if (key === "*" || key === "x") {
      e.preventDefault();
      performOperation("*");
    } else if (key === "/") {
      e.preventDefault();
      performOperation("/");
    }
  }, [inputDigit, inputDecimal, clear, performOperation]);

  useKeyboardManager("calculator", handleKeyDown);
}
