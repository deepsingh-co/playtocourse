import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * PlayToCourse mark: a rounded play button with a small learning path
 * sweeping beneath it. Works on light, dark and chartreuse surfaces.
 */
export function LogoMark({ className, tone = "brand" }: { className?: string; tone?: "brand" | "light" }) {
  const bg = tone === "light" ? "#1B240C" : "var(--brand)";
  const play = "#DDE8B4";
  const trail = tone === "light" ? "#FCFCFA" : "var(--on-brand)";
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="PlayToCourse"
      className={cn("h-9 w-9 shrink-0", className)}
    >
      <rect width="64" height="64" rx="17" fill={bg} />
      <path
        d="M26.5 19.2c0-2.1 2.3-3.4 4.1-2.3l17.6 11.5c1.7 1.1 1.7 3.6 0 4.7L30.6 44.6c-1.8 1.1-4.1-.2-4.1-2.3V19.2Z"
        fill={play}
      />
      <path
        d="M16.5 49.5c7.2 4.4 18.2 4.8 27.4.9"
        fill="none"
        stroke={trail}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="16.5" cy="49.5" r="2.8" fill={trail} />
    </svg>
  );
}

export function Logo({
  className,
  tone = "brand",
  href = "/",
  showWordmark = true,
}: {
  className?: string;
  tone?: "brand" | "light";
  href?: string;
  showWordmark?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="PlayToCourse home"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2",
        tone === "light" ? "text-[#1B240C]" : "text-ink",
        className,
      )}
    >
      <LogoMark className="h-9 w-9 transition-transform duration-300 group-hover:-rotate-3" tone={tone} />
      {showWordmark && (
        <span className="whitespace-nowrap font-display text-[1.16rem] font-bold leading-none tracking-[-0.035em]">
          Play<span className="font-medium">ToCourse</span>
        </span>
      )}
    </Link>
  );
}
