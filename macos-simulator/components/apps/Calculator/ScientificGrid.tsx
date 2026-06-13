import React from "react";

type SciButton = {
  label: string;
  action: () => void;
};

type Props = {
  performOperation: (op: string) => void;
  executeImmediate: (func: string) => void;
  inputDigit: (digit: string) => void;
};

export default function ScientificGrid({ performOperation, executeImmediate, inputDigit }: Props) {
  const Button = ({ label, action }: SciButton) => (
    <button
      onClick={action}
      className={`
        col-span-1 h-[3.3rem] text-[1.1rem] font-medium 
        rounded-full bg-[#333333] text-white
        active:opacity-70 transition-opacity hover:bg-[#404040]
      `}
    >
      {label}
    </button>
  );

  return (
    <div className="grid grid-cols-6 gap-[0.6rem] mr-[0.6rem]">
      {/* Row 1 */}
      <Button label="(" action={() => inputDigit("(")} />
      <Button label=")" action={() => inputDigit(")")} />
      <Button label="mc" action={() => {}} />
      <Button label="m+" action={() => {}} />
      <Button label="m-" action={() => {}} />
      <Button label="mr" action={() => {}} />

      {/* Row 2 */}
      <Button label="2nd" action={() => {}} />
      <Button label="x²" action={() => executeImmediate("^2")} />
      <Button label="x³" action={() => executeImmediate("^3")} />
      <Button label="xʸ" action={() => performOperation("^")} />
      <Button label="eˣ" action={() => executeImmediate("e^")} />
      <Button label="10ˣ" action={() => executeImmediate("10^")} />

      {/* Row 3 */}
      <Button label="1/x" action={() => executeImmediate("1/")} />
      <Button label="√x" action={() => executeImmediate("sqrt(")} />
      <Button label="∛x" action={() => executeImmediate("cbrt(")} />
      <Button label="ʸ√x" action={() => performOperation("nthRoot")} />
      <Button label="ln" action={() => executeImmediate("log(")} />
      <Button label="log₁₀" action={() => executeImmediate("log10(")} />

      {/* Row 4 */}
      <Button label="x!" action={() => executeImmediate("!")} />
      <Button label="sin" action={() => executeImmediate("sin(")} />
      <Button label="cos" action={() => executeImmediate("cos(")} />
      <Button label="tan" action={() => executeImmediate("tan(")} />
      <Button label="e" action={() => inputDigit("e")} />
      <Button label="EE" action={() => performOperation("E")} />

      {/* Row 5 */}
      <Button label="Rad" action={() => {}} />
      <Button label="sinh" action={() => executeImmediate("sinh(")} />
      <Button label="cosh" action={() => executeImmediate("cosh(")} />
      <Button label="tanh" action={() => executeImmediate("tanh(")} />
      <Button label="π" action={() => inputDigit("pi")} />
      <Button label="Rand" action={() => {}} />
    </div>
  );
}
