import IconBase from "./IconBase";

export default function SearchIcon({ size = 20, className = "", strokeWidth = 2 }) {
  return (
    <IconBase size={size} className={className} strokeWidth={strokeWidth}>
      <circle cx="11" cy="11" r="7" stroke="currentColor" fill="none" />
      <path d="m20 20-4.35-4.35" stroke="currentColor" strokeLinecap="round" />
    </IconBase>
  );
}
