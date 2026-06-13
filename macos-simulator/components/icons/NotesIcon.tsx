import IconBase from "./IconBase";

export default function NotesIcon({ size = 28, className = "" }) {
  return (
    <IconBase size={size} className={className}>
      <rect x="4" y="3" width="16" height="18" rx="2" fill="#fef08a" stroke="none" />
      <path d="M 4 7 H 20" stroke="#fcd34d" strokeWidth="1.5" />
      <path d="M 7 11 H 17 M 7 14 H 17 M 7 17 H 14" stroke="#fcd34d" strokeWidth="1" strokeLinecap="round" />
    </IconBase>
  );
}
