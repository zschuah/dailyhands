import type { CSSProperties } from "react";
import { twMerge } from "tailwind-merge";

type Props = {
  isOpen: boolean;
  className?: string;
};

const BAR_STYLE: CSSProperties = {
  transformBox: "fill-box",
  transformOrigin: "center",
};

// Three rounded bars matching the FaBars geometry (viewBox 0 0 448 512).
// The open state folds the outer bars into an X about their own centres.
const HamburgerIcon = ({ isOpen, className }: Props) => {
  return (
    <svg
      className={className}
      width="1em"
      height="1em"
      viewBox="0 0 448 512"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="32"
        y="96"
        width="384"
        height="64"
        rx="32"
        style={{
          ...BAR_STYLE,
          transform: isOpen
            ? "translateY(128px) rotate(45deg)"
            : "translateY(0) rotate(0deg)",
        }}
        className="transition-transform duration-250 ease-out motion-reduce:transition-none"
      />
      <rect
        x="32"
        y="224"
        width="384"
        height="64"
        rx="32"
        style={BAR_STYLE}
        className={twMerge(
          "transition-opacity duration-250 ease-out motion-reduce:transition-none",
          isOpen && "opacity-0",
        )}
      />
      <rect
        x="32"
        y="352"
        width="384"
        height="64"
        rx="32"
        style={{
          ...BAR_STYLE,
          transform: isOpen
            ? "translateY(-128px) rotate(-45deg)"
            : "translateY(0) rotate(0deg)",
        }}
        className="transition-transform duration-250 ease-out motion-reduce:transition-none"
      />
    </svg>
  );
};

export default HamburgerIcon;
