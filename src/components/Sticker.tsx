import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/format";

function buildStarPoints(spikes = 12, outer = 49, inner = 40.5, cx = 50, cy = 50): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(" ");
}

const STAR_POINTS = buildStarPoints();

export function Sticker({
  children,
  color = "#FFE14D",
  rotate = -4,
  className,
  style,
}: {
  children: ReactNode;
  color?: string;
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}) {
  // Tailwind emits `.relative` after `.absolute`, so drop the default positioning
  // when a caller explicitly positions the sticker with `absolute`.
  const isAbsolute = /(^|\s)absolute(\s|$)/.test(className ?? "");

  return (
    <span
      className={cn(
        "inline-flex min-h-[46px] shrink-0 select-none items-center justify-center px-6 py-2.5 text-center text-[10px] font-black uppercase leading-[1.05] tracking-[0.04em] sm:text-[11px]",
        !isAbsolute && "relative",
        className,
      )}
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <polygon
          points={STAR_POINTS}
          fill={color}
          stroke="#111111"
          strokeWidth="3.2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="relative z-10 whitespace-nowrap">{children}</span>
    </span>
  );
}
