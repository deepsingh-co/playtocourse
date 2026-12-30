import type { Platform, Resource, ResourceType } from "@/lib/types";
import { RESOURCE_META, cn } from "@/lib/format";

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5.2" />
      <circle cx="12" cy="12" r="3.9" />
      <circle cx="17.3" cy="6.7" r="1.05" fill="currentColor" stroke="none" />
    </svg>
  );
}

function YoutubeGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.2" y="5.2" width="19.6" height="13.6" rx="4.2" fill="currentColor" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10.1 9.1 15.6 12l-5.5 2.9V9.1Z" fill="#FBFBF5" />
    </svg>
  );
}

export function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  if (platform === "insta") return <InstagramGlyph className={className} />;
  return <YoutubeGlyph className={className} />;
}

export function PlatformPill({ platform, className }: { platform: Platform; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-1 text-[10px] font-black uppercase leading-none tracking-wide",
        platform === "insta" ? "bg-coral" : "bg-coral",
        className,
      )}
    >
      <PlatformIcon platform={platform} className="h-3 w-3" />
      {platform === "insta" ? "Instagram" : "YouTube"}
    </span>
  );
}

export function VerifiedSeal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("inline-block h-[18px] w-[18px] shrink-0", className)} aria-label="Verified" role="img">
      <path
        d="M12 1.8l2.4 1.9 3-.3 1 2.9 2.7 1.4-.7 2.9 1.6 2.6-2.1 2.2.2 3-2.9 1-1.4 2.7-3-.5-2.6 1.5-2.3-2-3 .1-1-2.9L2 16.9l.6-2.9L1.2 11l2.2-2.1-.1-3 3-.9L7.6 2.4l3 .4L12 1.8z"
        fill="#FF5C77"
        stroke="#111111"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M7.8 12.2l2.8 2.8 5.6-6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ResourceBadge({
  type,
  count,
  className,
}: {
  type: ResourceType;
  count?: number;
  className?: string;
}) {
  const meta = RESOURCE_META[type];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border-2 border-ink px-2 py-0.5 text-[10px] font-black uppercase leading-[1.2] tracking-wide",
        meta.bgClass,
        className,
      )}
    >
      {meta.short}
      {typeof count === "number" && count > 1 ? <span className="opacity-70">×{count}</span> : null}
    </span>
  );
}

const BADGE_ORDER: ResourceType[] = ["pdf", "prompt", "link", "image", "skill"];

/** Renders ONLY the resource types that are actually attached to a video. */
export function ResourceBadges({
  resources,
  className,
  size = "sm",
}: {
  resources: Pick<Resource, "type">[];
  className?: string;
  size?: "sm" | "xs";
}) {
  const counts = new Map<ResourceType, number>();
  for (const r of resources) counts.set(r.type, (counts.get(r.type) ?? 0) + 1);
  const types = BADGE_ORDER.filter((t) => counts.has(t));
  if (types.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {types.map((t) => (
        <ResourceBadge
          key={t}
          type={t}
          count={counts.get(t) ?? 1}
          className={size === "xs" ? "px-1.5 py-0 text-[9px]" : undefined}
        />
      ))}
    </div>
  );
}
