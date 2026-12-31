"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink, FileText, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { deletePost } from "@/app/studio-admin/actions";
import { ResourceBadges } from "@/components/PlatformBadges";
import { useToast } from "@/components/Toast";
import { cn, formatDate } from "@/lib/format";
import type { Platform, ResourceType } from "@/lib/types";

export interface PostRow {
  id: string;
  title: string;
  slug: string;
  created_at: string;
  is_published: boolean;
  channelName: string;
  channelHandle: string;
  channelPlatform: Platform;
  accent: string;
  resources: { type: ResourceType }[];
  clicks: number;
}

function ChannelChip({ row }: { row: PostRow }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink font-mono-code text-[10px] font-black uppercase shadow-brut-sm"
        style={{ backgroundColor: row.accent }}
        aria-hidden="true"
      >
        {row.channelPlatform === "insta" ? "IG" : "YT"}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-black leading-tight">{row.channelName}</p>
        <p className="truncate font-mono-code text-[11px] font-bold text-ink/55">{row.channelHandle}</p>
      </div>
    </div>
  );
}

function RowActions({
  row,
  adminPath,
  onDelete,
}: {
  row: PostRow;
  adminPath: string;
  onDelete: (row: PostRow) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 md:flex-nowrap md:justify-end">
      <Link
        href={`${adminPath}/edit/${row.id}`}
        className="brut-btn brut-btn-sm bg-sun px-2.5 py-1.5 text-[10px]"
        aria-label={`Edit ${row.title}`}
      >
        <Pencil className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        Edit
      </Link>
      <a
        href={`/video/${row.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="brut-btn brut-btn-sm bg-sky px-2.5 py-1.5 text-[10px]"
        aria-label={`Open live view of ${row.title}`}
      >
        <ExternalLink className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        View Live
      </a>
      <button
        type="button"
        onClick={() => onDelete(row)}
        className="brut-btn brut-btn-sm bg-coral px-2.5 py-1.5 text-[10px]"
        aria-label={`Delete ${row.title}`}
      >
        <Trash2 className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        Delete
      </button>
    </div>
  );
}

export function PostsTable({ rows, adminPath }: { rows: PostRow[]; adminPath: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [pendingDelete, setPendingDelete] = useState<PostRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [, startTransition] = useTransition();

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (platformFilter !== "all" && row.channelPlatform !== platformFilter) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q) ||
        row.channelName.toLowerCase().includes(q) ||
        row.channelHandle.toLowerCase().includes(q)
      );
    });
  }, [rows, search, platformFilter]);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    const result = await deletePost(pendingDelete.id);
    setDeleting(false);
    if (result.ok) {
      toast("Post deleted.", "success");
      setPendingDelete(null);
      startTransition(() => router.refresh());
    } else {
      toast(result.error || "Could not delete the post.", "error");
    }
  }

  if (rows.length === 0) {
    return (
      <div className="brut-card flex flex-col items-center px-5 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-brut border-ink bg-sun shadow-brut">
          <FileText className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-xl font-black uppercase tracking-tight">No videos yet</h3>
        <p className="mt-1.5 max-w-sm text-sm font-medium text-ink/65">
          Click &ldquo;Sync YouTube Videos&rdquo; above to import real uploads, or add a video post manually.
        </p>
        <Link href={`${adminPath}/new-post`} className="brut-btn mt-5 bg-lime px-5 py-2.5">
          <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
          Add Video / Resource
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Search + platform filter bar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
            strokeWidth={2.8}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by video title, channel, or handle…"
            aria-label="Search videos"
            className="brut-input py-2 pl-9 pr-9 text-sm"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-sun"
            >
              <X className="h-3.5 w-3.5" strokeWidth={3} />
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", `All (${rows.length})`],
              ["youtube", `YouTube (${rows.filter((r) => r.channelPlatform === "youtube").length})`],
              ["insta", `Instagram (${rows.filter((r) => r.channelPlatform === "insta").length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPlatformFilter(key)}
              className={cn(
                "brut-pill transition-colors",
                platformFilter === key ? "bg-ink text-paper shadow-brut-sm" : "bg-paper hover:bg-white",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="brut-card px-5 py-10 text-center">
          <p className="text-base font-black uppercase">No matching videos</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setPlatformFilter("all");
            }}
            className="brut-btn brut-btn-sm mt-3 bg-sun"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
      {/* Desktop / tablet table */}
      <div className="brut-card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead>
              <tr className="border-b-brut border-ink bg-white/70 text-[10px] font-black uppercase tracking-[0.12em] text-ink/60">
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Post</th>
                <th className="px-4 py-3">Resources</th>
                <th className="px-4 py-3">Published</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.id} className="border-b-2 border-ink/15 align-top last:border-b-0 hover:bg-white/60">
                  <td className="px-4 py-3.5">
                    <ChannelChip row={row} />
                  </td>
                  <td className="max-w-[290px] px-4 py-3.5">
                    <Link
                      href={`${adminPath}/edit/${row.id}`}
                      className="block text-sm font-black leading-snug tracking-tight hover:underline hover:decoration-2 hover:underline-offset-2"
                    >
                      {row.title}
                    </Link>
                    <p className="mt-1 font-mono-code text-[11px] font-semibold text-ink/50">/video/{row.slug}</p>
                    {!row.is_published ? (
                      <span className="brut-pill mt-1.5 bg-coral">Draft</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5">
                    <ResourceBadges resources={row.resources} />
                    <p className="mt-1.5 text-[11px] font-bold text-ink/50">{row.clicks} clicks</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-ink/65">
                    {formatDate(row.created_at)}
                  </td>
                  <td className="px-4 py-3.5">
                    <RowActions row={row} adminPath={adminPath} onDelete={setPendingDelete} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile stacked cards */}
      <div className="flex flex-col gap-3.5 md:hidden">
        {filteredRows.map((row) => (
          <article key={row.id} className="brut-card p-3.5">
            <div className="flex items-start justify-between gap-2">
              <ChannelChip row={row} />
              <span className="whitespace-nowrap text-[11px] font-bold text-ink/55">{formatDate(row.created_at)}</span>
            </div>
            <Link
              href={`${adminPath}/edit/${row.id}`}
              className="mt-3 block text-[15px] font-black leading-snug tracking-tight"
            >
              {row.title}
            </Link>
            <p className="mt-0.5 break-all font-mono-code text-[10px] font-semibold text-ink/50">/video/{row.slug}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <ResourceBadges resources={row.resources} />
              <span className="text-[11px] font-bold text-ink/50">{row.clicks} clicks</span>
            </div>
            <div className="mt-3 border-t-2 border-dashed border-ink/20 pt-3">
              <RowActions row={row} adminPath={adminPath} onDelete={setPendingDelete} />
            </div>
          </article>
        ))}
      </div>
        </>
      )}

      {pendingDelete ? (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Confirm delete">
          <button
            type="button"
            aria-label="Cancel delete"
            className="absolute inset-0 cursor-default bg-ink/60 backdrop-blur-[2px]"
            onClick={() => (deleting ? undefined : setPendingDelete(null))}
          />
          <div className="brut-card-lg relative z-10 w-full max-w-md animate-pop-in overflow-hidden bg-paper">
            <div className="flex items-center justify-between border-b-brut border-ink bg-coral px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide">
                <AlertTriangle className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Delete this post?
              </p>
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm disabled:opacity-50"
              >
                <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              </button>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-sm font-medium leading-relaxed text-ink/80">
                You are about to permanently delete{" "}
                <strong className="font-black text-ink">“{pendingDelete.title}”</strong> and all{" "}
                {pendingDelete.resources.length} attached resource
                {pendingDelete.resources.length === 1 ? "" : "s"}. This cannot be undone.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  disabled={deleting}
                  className="brut-btn bg-paper px-4 py-2.5"
                >
                  Keep Post
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete()}
                  disabled={deleting}
                  className="brut-btn bg-coral px-4 py-2.5"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  {deleting ? "Deleting…" : "Yes, Delete Post"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
