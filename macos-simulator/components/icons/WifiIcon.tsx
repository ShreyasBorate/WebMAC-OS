import IconBase from "./IconBase";

export default function WifiIcon({ size = 16, className = "", strokeWidth = 1.5 }) {
  return (
    <IconBase size={size} className={className} strokeWidth={strokeWidth}>
      <path d="M12 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" fill="currentColor" stroke="none" />
      <path d="M8.5 15.5a5 5 0 0 1 7 0" fill="none" stroke="currentColor" strokeLinecap="round" />
      <path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" fill="none" stroke="currentColor" strokeLinecap="round" />
      <path d="M2.5 9.5a14 14 0 0 1 19 0" fill="none" stroke="currentColor" strokeLinecap="round" />
    </IconBase>
  );
}
