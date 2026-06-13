import IconBase from "./IconBase";

export default function DesktopIcon({ size = 18, className = "", strokeWidth = 1.5 }) {
  return (
    <IconBase size={size} className={className} strokeWidth={strokeWidth}>
      <rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" fill="none" />
      <path d="M8 21h8M12 17v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
    </IconBase>
  );
}
