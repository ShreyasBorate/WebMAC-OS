import IconBase from "./IconBase";

export default function LaunchpadIcon({ size = 28, className = "" }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="#94a3b8" stroke="none" />
      <rect x="7" y="7" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="11" y="7" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="15" y="7" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="7" y="11" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="11" y="11" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="15" y="11" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="7" y="15" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="11" y="15" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
      <rect x="15" y="15" width="2" height="2" rx="0.5" fill="#ffffff" stroke="none" />
    </IconBase>
  );
}
