import IconBase from "./IconBase";

export default function BluetoothIcon({ size = 18, className = "", strokeWidth = 1.5 }) {
  return (
    <IconBase size={size} className={className} strokeWidth={strokeWidth}>
      <path d="m5 7 14 10-7 5V2l7 5L5 17" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
    </IconBase>
  );
}
