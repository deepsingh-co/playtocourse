import { cn, initials } from "@/lib/format";

const sizeMap = {
  sm: "h-9 w-9 text-[11px]",
  md: "h-14 w-14 text-base",
  lg: "h-20 w-20 text-xl",
  xl: "h-28 w-28 text-3xl sm:h-32 sm:w-32",
} as const;

export function ChannelAvatar({
  name,
  avatarUrl,
  accent = "#FFE14D",
  size = "md",
  className,
}: {
  name: string;
  avatarUrl: string | null;
  accent?: string;
  size?: keyof typeof sizeMap;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-brut border-ink shadow-brut-sm",
        sizeMap[size],
        className,
      )}
      style={{ backgroundColor: accent }}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt={`${name} avatar`} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="font-black tracking-tight text-ink" aria-hidden="true">
          {initials(name)}
        </span>
      )}
    </span>
  );
}
