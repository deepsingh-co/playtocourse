"use client";

import { useMemo, useState } from "react";
import { Search, SearchX, X } from "lucide-react";
import { BlogCard } from "@/components/BlogCard";
import { cn } from "@/lib/format";
import type { BlogCardData, Platform } from "@/lib/types";

type Filter = "all" | Platform;

export function BlogExplorer({ posts }: { posts: BlogCardData[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(
    () => ({
      all: posts.length,
      insta: posts.filter((post) => post.channel.platform === "insta").length,
      youtube: posts.filter((post) => post.channel.platform === "youtube").length,
    }),
    [posts],
  );

  const trimmed = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    const terms = trimmed.split(/\s+/).filter(Boolean);
    return posts.filter((post) => {
      if (filter !== "all" && post.channel.platform !== filter) return false;
      if (terms.length === 0) return true;
      const haystack = [post.title, post.excerpt, post.channel.name, post.channel.handle].join(" ").toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [posts, filter, trimmed]);

  const chips: { key: Filter; label: string; activeClass: string }[] = [
    { key: "all", label: `All guides (${counts.all})`, activeClass: "bg-lime" },
    { key: "insta", label: `Instagram (${counts.insta})`, activeClass: "bg-coral" },
    { key: "youtube", label: `YouTube (${counts.youtube})`, activeClass: "bg-coral" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter guides by platform">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              aria-pressed={filter === chip.key}
              onClick={() => setFilter(chip.key)}
              className={cn(
                "rounded-full border-brut border-ink px-4 py-2 text-xs font-black uppercase leading-none tracking-tight transition-all duration-100",
                filter === chip.key ? `${chip.activeClass} shadow-brut-sm` : "bg-paper hover:bg-white",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-[320px]">
          <label htmlFor="blog-search" className="sr-only">
            Search blog guides
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/55"
            strokeWidth={2.8}
            aria-hidden="true"
          />
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search guides, creators or topics..."
            className="w-full rounded-xl border-brut border-ink bg-white py-2.5 pl-9 pr-10 text-sm font-semibold text-ink shadow-brut-sm outline-none placeholder:font-medium placeholder:text-ink/40 focus:shadow-brut [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-sun transition-transform hover:-translate-y-[calc(50%+1px)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {posts.length > 0 ? (
        <p className="mt-4 font-mono-code text-[11px] font-bold uppercase tracking-wide text-ink/50" aria-live="polite">
          Showing {filtered.length} of {posts.length} {posts.length === 1 ? "guide" : "guides"}
          {trimmed ? ` for “${query.trim()}”` : ""}
        </p>
      ) : null}

      {filtered.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 lg:gap-6">
          {filtered.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>
      ) : posts.length > 0 ? (
        <div className="brut-card mt-5 flex flex-col items-center px-5 py-12 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-brut border-ink bg-coral shadow-brut">
            <SearchX className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-2xl font-black uppercase tracking-tight">No guides match that search</h2>
          <p className="mt-2 max-w-md text-sm font-medium text-ink/70">
            Try a different keyword, or clear the filters to see every published guide again.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
            className="brut-btn mt-5 bg-sun px-5 py-2.5"
          >
            Clear filters
          </button>
        </div>
      ) : null}
    </div>
  );
}
