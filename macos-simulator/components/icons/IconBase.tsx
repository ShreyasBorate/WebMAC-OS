import type { PropsWithChildren, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & {
  className?: string;
  size?: number;
};

export default function IconBase({
  children,
  className = "",
  size,
  viewBox = "0 0 24 24",
  ...props
}: PropsWithChildren<IconProps>) {
  return (
    <svg
      viewBox={viewBox}
      fill="none"
      className={size ? className : `w-full h-full ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      {...(size ? { width: size, height: size } : {})}
      {...props}
    >
      {children}
    </svg>
  );
}
