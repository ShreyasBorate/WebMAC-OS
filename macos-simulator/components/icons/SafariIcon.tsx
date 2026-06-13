import IconBase from "./IconBase";

export default function SafariIcon({ size = 28, className = "" }) {
  return (
    <IconBase size={size} className={className}>
      <circle cx="12" cy="12" r="10" fill="#ffffff" stroke="none" />
      <circle cx="12" cy="12" r="9" fill="#bae6fd" stroke="#0ea5e9" strokeWidth="1.5" />
      <path d="M 12 4 V 6 M 12 18 V 20 M 4 12 H 6 M 18 12 H 20" stroke="#0ea5e9" strokeWidth="1" />
      <polygon points="14,7 17,17 7,14 10,10" fill="#ef4444" stroke="none" />
      <polygon points="14,7 10,10 7,14" fill="#ffffff" stroke="none" />
    </IconBase>
  );
}
