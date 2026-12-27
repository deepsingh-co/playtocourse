import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotebookPen } from "lucide-react";
import { NotesBrowser } from "@/components/notes-browser";
import { getAuthUser } from "@/lib/auth/session";
import { getNotesForUser } from "@/lib/queries/courses";

export const metadata: Metadata = {
  title: "My notes",
  description: "Every note you’ve written, pinned to the exact second in the lesson.",
  robots: { index: false, follow: false },
};

export default async function NotesPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/notes");

  const noteRows = await getNotesForUser(user.id);
  const initialNotes = noteRows.map((note) => ({
    id: note.id,
    body: note.body,
    timestampSeconds: note.timestampSeconds,
    createdAt: note.createdAt,
    courseSlug: note.courseSlug,
    courseTitle: note.courseTitle,
    lessonId: note.lessonId,
    lessonTitle: note.lessonTitle,
  }));

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-4xl">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <NotebookPen className="h-3.5 w-3.5 text-brand" aria-hidden />
            Notebook
          </p>
          <h1 className="mt-2.5 text-balance font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.032em] text-ink sm:text-[2.5rem]">
            Your notes, pinned to{" "}
            <span className="font-serif text-[1.07em] font-normal italic text-brand">the moment.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-ink-soft">
            Everything you write during a lesson is collected here with its course and timestamp. Press the time chip
            on any note to jump straight back to that second in the video — revision without the rewatch.
          </p>
        </div>

        <NotesBrowser initialNotes={initialNotes} />
      </div>
    </div>
  );
}
