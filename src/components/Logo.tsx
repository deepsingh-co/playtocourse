import Link from "next/link";
import { Code2, Gamepad2 } from "lucide-react";
import { cn } from "@/lib/format";

export function Logo({
  href = "/",
  admin = false,
  className,
  compact = false,
}: {
  href?: string;
  admin?: boolean;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={admin ? "Play To Course Admin — dashboard" : "Play To Course — home"}
      className={cn("group inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <span className="relative flex h-10 w-11 rotate-[-5deg] items-center justify-center rounded-xl border-brut border-ink bg-lime shadow-brut-sm transition-transform duration-100 group-hover:-translate-y-0.5">
        <Gamepad2 className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
        <Code2
          className="absolute -right-1.5 -top-2 h-[18px] w-[18px] rounded-full border-2 border-ink bg-paper p-[2px]"
          strokeWidth={3}
          aria-hidden="true"
        />
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "whitespace-nowrap font-black leading-none tracking-[-0.045em]",
            compact ? "text-lg sm:text-xl" : "text-[22px] sm:text-[26px]",
          )}
        >
          Play To Course
        </span>
        {admin ? (
          <span className="brut-pill hidden rotate-[-3deg] bg-ink px-1.5 py-0.5 text-[8px] text-paper min-[380px]:inline-flex">
            ADMIN
          </span>
        ) : (
          <span className="brut-pill rotate-[5deg] bg-coral px-1.5 py-0.5 text-[8px]">v1.4</span>
        )}
      </span>
    </Link>
  );
}
