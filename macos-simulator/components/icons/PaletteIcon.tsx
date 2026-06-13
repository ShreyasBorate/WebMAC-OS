import IconBase from "./IconBase";

export default function PaletteIcon({ size = 18, className = "" }) {
  return (
    <IconBase size={size} className={className}>
      <path d="M12 2a10 10 0 1 0 10 10 10 10 0 0 0-10-10Zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8Z" fill="currentColor" stroke="none" />
      <circle cx="7.5" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="13.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
    </IconBase>
  );
}
