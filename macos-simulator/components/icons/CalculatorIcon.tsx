import React from "react";
import IconBase from "./IconBase";

function CalculatorIcon({ size = 28, className = "" }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="4" y="2" width="16" height="20" rx="3" fill="#f97316" stroke="none" />
      <rect x="7" y="5" width="10" height="3" rx="0.5" fill="white" stroke="none" />
      <rect x="7" y="10" width="3" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="11" y="10" width="3" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="15" y="10" width="2" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="7" y="14" width="3" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="11" y="14" width="3" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="15" y="14" width="2" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="7" y="18" width="8" height="2" rx="0.5" fill="white" stroke="none" />
      <rect x="16" y="18" width="1" height="2" rx="0.5" fill="white" stroke="none" />
    </IconBase>
  );
}

export default React.memo(CalculatorIcon);
