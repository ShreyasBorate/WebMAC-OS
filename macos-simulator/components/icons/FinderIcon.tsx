import IconBase from "./IconBase";

export default function FinderIcon({ size, className = "" }: { size?: number; className?: string }) {
  return (
    <IconBase size={size} className={className}>
      <rect width="24" height="24" rx="5" fill="#4DA3FF" />
      <path
        d="M12 4V20"
        stroke="white"
        strokeWidth="1.5"
      />
    </IconBase>
  );
}
