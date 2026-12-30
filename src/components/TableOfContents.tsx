import type { TocHeading } from "@/lib/blog";
import { cn } from "@/lib/format";

export function TocList({ headings, className }: { headings: TocHeading[]; className?: string }) {
  return (
    <ol className={cn("space-y-1", className)}>
      {headings.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            className={cn(
              "block rounded-lg border-2 border-transparent px-2 py-1 text-[13px] font-bold leading-snug text-ink/80 transition-colors hover:border-ink hover:bg-sun hover:text-ink",
              heading.level === 3 && "pl-5 text-[12px] font-semibold text-ink/65",
            )}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );
}
