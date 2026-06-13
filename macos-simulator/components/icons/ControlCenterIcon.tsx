import IconBase from "./IconBase";

export default function ControlCenterIcon({ size = 16, className = "", strokeWidth = 1.5 }) {
  return (
    <IconBase size={size} className={className} strokeWidth={strokeWidth}>
      <circle cx="7" cy="7" r="2.5" stroke="currentColor" fill="none" />
      <circle cx="17" cy="17" r="2.5" stroke="currentColor" fill="none" />
      <path d="M10 7h11M3 17h11" stroke="currentColor" strokeLinecap="round" />
    </IconBase>
  );
}
