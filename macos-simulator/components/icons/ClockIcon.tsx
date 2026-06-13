import IconBase from "./IconBase";

export default function ClockIcon({ size = 28, className = "" }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="10" fill="#1c1c1e" stroke="none" />
      <circle cx="12" cy="12" r="9" fill="#000000" stroke="#ff9f0a" strokeWidth="1" />
      <path d="M 12 6 V 12 L 16 12" stroke="#ff9f0a" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </IconBase>
  );
}
