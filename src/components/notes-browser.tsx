"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CircleAlert,
  Compass,
  LoaderCircle,
  NotebookPen,
  Play,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { formatClock, formatDate, formatRelative, pluralize } from "@/lib/utils";

export type NoteItem = {
  id: string;
  body: string;
  timestampSeconds: number;
  createdAt: string;
  courseSlug: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
};

export function NotesBrowser({ initialNotes }: { initialNotes: NoteItem[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [query, setQuery] = useState("");
  const [course, setCourse] = useState("all");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const courseOptions = useMemo(() => {
    const map = new Map<string, { slug: string; title: string; count: number }>();
    for (const note of notes) {
      const entry = map.get(note.courseSlug) ?? { slug: note.courseSlug, title: note.courseTitle, count: 0 };
      entry.count += 1;
      map.set(note.courseSlug, entry);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((note) => {
      if (course !== "all" && note.courseSlug !== course) return false;
      if (!q) return true;
      return (
        note.body.toLowerCase().includes(q) ||
        note.lessonTitle.toLowerCase().includes(q) ||
        note.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [notes, query, course]);

  const grouping = useMemo(() => {
    const groups: { slug: string; title: string; notes: NoteItem[] }[] = [];
    for (const note of filtered) {
      const last = groups[groups.length - 1];
      if (last && last.slug === note.courseSlug) last.notes.push(note);
      else groups.push({ slug: note.courseSlug, title: note.courseTitle, notes: [note] });
    }
    return groups;
  }, [filtered]);

  const isFiltering = query.trim().length > 0 || course !== "all";

  async function handleDelete(noteId: string) {
    if (deletingId) return;
    setDeletingId(noteId);
    setError(null);
    const result = await apiRequest<{ ok: boolean }>("/api/notes", {
      method: "DELETE",
      body: { noteId },
    });
    if (!result.ok) {
      setDeletingId(null);
      if (result.status === 401) {
        router.replace("/login?next=/notes");
        router.refresh();
        return;
      }
      if (result.status === 404) {
        // Already gone — keep the UI in sync.
        setNotes((prev) => prev.filter((n) => n.id !== noteId));
        setConfirmId(null);
        return;
      }
      setError(result.error);
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    setConfirmId(null);
    setDeletingId(null);
    router.refresh();
  }

  function clearFilters() {
    setQuery("");
    setCourse("all");
  }

  if (notes.length === 0) {
    return (
      <div className="card mt-8 flex flex-col items-center px-6 py-16 text-center shadow-soft">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-lime text-on-lime">
          <NotebookPen className="h-7 w-7" aria-hidden />
        </span>
        <h2 className="mt-5 font-display text-[1.6rem] font-semibold tracking-[-0.025em] text-ink">
          No notes yet — your first one takes ten seconds.
        </h2>
        <p className="mx-auto mt-2.5 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
          While you watch a lesson, open the <strong className="font-semibold text-ink">My notes</strong> tab, type a
          thought and save it. It’s pinned to the exact second in the video, so you can jump straight back.
        </p>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
          <Link href="/dashboard" className="btn btn-primary">
            <Play className="h-4 w-4 fill-current" aria-hidden />
            Open today’s plan
          </Link>
          <Link href="/courses" className="btn btn-secondary">
            <Compass className="h-4 w-4 text-brand" aria-hidden />
            Browse the library
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* Toolbar */}
      <div className="card flex flex-col gap-3 p-3 shadow-soft sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full bg-paper-2 px-4">
          <Search className="h-4 w-4 shrink-0 text-ink-mute" aria-hidden />
          <label htmlFor="notes-search" className="sr-only">
            Search notes
          </label>
          <input
            id="notes-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes, lessons or courses…"
            maxLength={100}
            className="min-w-0 flex-1 bg-transparent py-2.5 text-[0.92rem] text-ink outline-none placeholder:text-ink-mute"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-mute hover:bg-card hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          <label htmlFor="notes-course" className="sr-only">
            Filter by course
          </label>
          <select
            id="notes-course"
            value={course}
            onChange={(event) => setCourse(event.target.value)}
            className="text-input !w-auto max-w-[230px] !rounded-full !py-2 !text-[0.88rem]"
          >
            <option value="all">All courses ({notes.length})</option>
            {courseOptions.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.title} ({option.count})
              </option>
            ))}
          </select>
          {isFiltering && (
            <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm shrink-0">
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.86rem] font-medium text-ink-mute" aria-live="polite">
          {isFiltering ? (
            <>
              Showing <span className="font-semibold text-ink">{filtered.length}</span> of {notes.length}{" "}
              {pluralize(notes.length, "note")}
            </>
          ) : (
            <>
              <span className="font-semibold text-ink">{notes.length}</span>{" "}
              {pluralize(notes.length, "note")} across {courseOptions.length} {pluralize(courseOptions.length, "course")}
            </>
          )}
        </p>
        <p className="text-[0.8rem] text-ink-mute">Only you can see your notes.</p>
      </div>

      {error && (
        <div role="alert" className="alert-error mt-4 flex items-start gap-2">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-2 text-ink-mute">
            <Search className="h-5 w-5" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-[1.3rem] font-semibold tracking-[-0.02em] text-ink">
            No notes match that search.
          </h2>
          <p className="mt-1.5 text-[0.9rem] text-ink-soft">Try a different word, or show notes from every course.</p>
          <button type="button" onClick={clearFilters} className="btn btn-secondary btn-sm mt-5">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-8">
          {grouping.map((group) => (
            <section key={`${group.slug}-${group.notes[0].id}`} aria-label={group.title}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-lime text-on-lime">
                    <BookOpen className="h-4 w-4" aria-hidden />
                  </span>
                  <h2 className="truncate font-display text-[1.12rem] font-semibold tracking-[-0.015em] text-ink">
                    <Link href={`/courses/${group.slug}`} className="hover:text-brand">
                      {group.title}
                    </Link>
                  </h2>
                </div>
                <span className="shrink-0 text-[0.78rem] font-semibold text-ink-mute">
                  {group.notes.length} {pluralize(group.notes.length, "note")}
                </span>
              </div>

              <ul className="mt-3 space-y-3">
                {group.notes.map((note) => {
                  const confirming = confirmId === note.id;
                  const deleting = deletingId === note.id;
                  return (
                    <li key={note.id} className="card p-4 shadow-soft transition-shadow hover:shadow-lift md:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[0.8rem] font-semibold text-ink-soft">{note.lessonTitle}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <Link
                              href={`/learn/${note.courseSlug}?lesson=${note.lessonId}&t=${note.timestampSeconds}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[0.76rem] font-semibold text-on-brand transition-colors hover:bg-brand-hover"
                              title="Open the lesson at this exact moment"
                            >
                              <Play className="h-3 w-3 fill-current" aria-hidden />
                              {formatClock(note.timestampSeconds)}
                            </Link>
                            <span className="text-[0.76rem] text-ink-mute" title={formatDate(note.createdAt)}>
                              {formatRelative(note.createdAt)}
                            </span>
                          </div>
                        </div>

                        {confirming ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[0.78rem] font-medium text-ink-soft">Delete this note?</span>
                            <button
                              type="button"
                              onClick={() => handleDelete(note.id)}
                              disabled={deleting}
                              className="inline-flex items-center gap-1.5 rounded-full bg-danger px-3 py-1.5 text-[0.78rem] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                            >
                              {deleting && <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />}
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              disabled={deleting}
                              className="rounded-full border border-line px-3 py-1.5 text-[0.78rem] font-semibold text-ink-soft hover:bg-paper-2 disabled:opacity-60"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(note.id)}
                            aria-label={`Delete note from ${note.lessonTitle}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-danger-bg hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        )}
                      </div>

                      <p className="mt-3 whitespace-pre-wrap break-words text-[0.96rem] leading-relaxed text-ink">
                        {note.body}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
