import Link from "next/link";
import { Gamepad2, GraduationCap } from "lucide-react";
import { cn } from "@/lib/format";
import { SITE_NAME } from "@/lib/config";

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
      aria-label={admin ? `${SITE_NAME} Admin — dashboard` : `${SITE_NAME} — home`}
      className={cn("group inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <span className="relative flex h-10 w-11 shrink-0 rotate-[-5deg] items-center justify-center rounded-xl border-brut border-ink bg-lime shadow-brut-sm transition-transform duration-100 group-hover:-translate-y-0.5">
        <Gamepad2 className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
        <GraduationCap
          className="absolute -right-1.5 -top-2 h-[19px] w-[19px] rounded-full border-2 border-ink bg-paper p-[2.5px]"
          strokeWidth={3}
          aria-hidden="true"
        />
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className={cn(
            "whitespace-nowrap font-black leading-none tracking-[-0.045em]",
            compact ? "text-lg sm:text-xl" : "text-[21px] sm:text-[25px]",
          )}
        >
          {SITE_NAME}
        </span>
        {admin ? (
          <span className="brut-pill hidden rotate-[-3deg] bg-ink px-1.5 py-0.5 text-[8px] text-paper min-[380px]:inline-flex">
            ADMIN
          </span>
        ) : (
          <span className="brut-pill hidden rotate-[5deg] bg-coral px-1.5 py-0.5 text-[8px] min-[380px]:inline-flex">
            BLOG
          </span>
        )}
      </span>
    </Link>
  );
}
