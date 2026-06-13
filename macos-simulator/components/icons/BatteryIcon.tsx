import IconBase from "./IconBase";

export default function BatteryIcon({ size = 16, className = "", strokeWidth = 1.5 }) {
  return (
    <IconBase size={size} className={className} strokeWidth={strokeWidth}>
      <rect x="2" y="7" width="16" height="10" rx="2" stroke="currentColor" fill="none" />
      <path d="M20 10v4" stroke="currentColor" strokeLinecap="round" />
      <rect x="4" y="9" width="8" height="6" rx="0.5" fill="currentColor" stroke="none" />
    </IconBase>
  );
}
