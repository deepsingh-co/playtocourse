"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  ExternalLink,
  Info,
  LayoutDashboard,
  ListChecks,
  LoaderCircle,
  Lock,
  NotebookPen,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { AchievementCelebration, type EarnedAchievement } from "@/components/learn/achievement-celebration";
import { apiRequest } from "@/lib/client-api";
import { useYouTubePlayer } from "@/lib/use-youtube-player";
import { cn, formatClock, formatDate, formatDuration, formatRelative, pluralize } from "@/lib/utils";

/* ───────────────────────────── Types ───────────────────────────── */

export type LearnQuizQuestion = { id: string; prompt: string; options: string[] };

export type LearnPlayerLesson = {
  id: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  summary: string;
  notes: {
    summary: string;
    keyPoints: string[];
    keyTerms?: { term: string; definition: string }[];
    takeaway?: string;
  };
  videoStartSeconds: number;
  durationSeconds: number;
  position: number;
  quiz: LearnQuizQuestion[];
};

export type LearnPlayerNote = {
  id: string;
  lessonId: string;
  body: string;
  timestampSeconds: number;
  createdAt: string;
};

export type LearnPlayerCourse = {
  slug: string;
  title: string;
  youtubeId: string;
  channelTitle: string;
  source: string;
  isPublic: boolean;
  generationNote: string;
};

export type LearnPlayerProps = {
  course: LearnPlayerCourse;
  modules: { id: string; title: string }[];
  lessons: LearnPlayerLesson[];
  initialLessonId: string;
  initialAtSeconds: number | null;
  completedLessonIds: string[];
  skippedLessonIds: string[];
  initialNotes: LearnPlayerNote[];
  hasPlacement: boolean;
  placementCount: number;
  initialAchievement: EarnedAchievement | null;
};

type Tab = "notes" | "mynotes" | "quiz";

type QuizResultItem = {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
  timestampSeconds: number;
};

type QuizSubmission = {
  score: number;
  total: number;
  passed: boolean;
  results: QuizResultItem[];
};

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function scrollToPlayer() {
  const el = document.getElementById("lesson-player");
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ───────────────────────────── Main component ───────────────────────────── */

export function LearnPlayer({
  course,
  modules,
  lessons,
  initialLessonId,
  initialAtSeconds,
  completedLessonIds,
  skippedLessonIds,
  initialNotes,
  hasPlacement,
  placementCount,
  initialAchievement,
}: LearnPlayerProps) {
  const [currentId, setCurrentId] = useState(
    () => (lessons.some((l) => l.id === initialLessonId) ? initialLessonId : lessons[0].id),
  );
  const currentIndex = Math.max(
    0,
    lessons.findIndex((l) => l.id === currentId),
  );
  const lesson = lessons[currentIndex];
  const prevLesson = lessons[currentIndex - 1] ?? null;
  const nextLesson = lessons[currentIndex + 1] ?? null;

  /* Progress */
  const [completed, setCompleted] = useState<Set<string>>(() => new Set(completedLessonIds));
  const [progressBusy, setProgressBusy] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const skippedSet = useMemo(() => new Set(skippedLessonIds), [skippedLessonIds]);

  /* Achievements: earned trophy (persisted) + celebration overlay */
  const [achievement, setAchievement] = useState<EarnedAchievement | null>(initialAchievement);
  const [celebrationOpen, setCelebrationOpen] = useState(false);

  /* Tabs */
  const [tab, setTab] = useState<Tab>("notes");

  /* Notes */
  const [notes, setNotes] = useState<LearnPlayerNote[]>(initialNotes);
  const [noteText, setNoteText] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteFlash, setNoteFlash] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Quiz */
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizBusy, setQuizBusy] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<QuizSubmission | null>(null);

  /* Mobile outline drawer */
  const [outlineOpen, setOutlineOpen] = useState(false);

  const router = useRouter();
  const {
    containerRef: playerContainerRef,
    ready: playerReady,
    playing: playerPlaying,
    lessonEnded: playerLessonEnded,
    playerError: playerErrorMessage,
    load: loadPlayer,
    seekAndPlay: playerSeekAndPlay,
    getCurrentTime: playerGetCurrentTime,
  } = useYouTubePlayer({
    videoId: course.youtubeId,
    initialStartSeconds: lesson.videoStartSeconds,
    lessonEndSeconds: lesson.videoStartSeconds + lesson.durationSeconds,
    initialSeekSeconds: initialAtSeconds,
  });

  useEffect(() => {
    return () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!outlineOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOutlineOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [outlineOpen]);

  const isDone = completed.has(lesson.id);
  // A lesson that is completed stays in the plan even if a placement check also marked it as known.
  const activeLessons = useMemo(
    () => lessons.filter((l) => !skippedSet.has(l.id) || completed.has(l.id)),
    [lessons, skippedSet, completed],
  );
  const completedActiveCount = activeLessons.filter((l) => completed.has(l.id)).length;
  // Every lesson skipped by placement behaves like a finished course (matches courseProgressPercent).
  const percent = activeLessons.length === 0 ? 100 : Math.round((completedActiveCount / activeLessons.length) * 100);
  const courseComplete = activeLessons.every((l) => completed.has(l.id));
  const lessonNotes = useMemo(
    () => notes.filter((n) => n.lessonId === lesson.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notes, lesson.id],
  );

  function goToLogin() {
    const next = encodeURIComponent(`/learn/${course.slug}?lesson=${lesson.id}`);
    router.push(`/login?next=${next}`);
  }

  function goToLesson(id: string) {
    if (id === currentId) {
      setOutlineOpen(false);
      return;
    }
    const target = lessons.find((l) => l.id === id);
    if (!target) return;

    setCurrentId(id);
    setTab("notes");
    setOutlineOpen(false);
    setProgressError(null);

    // Reset per-lesson quiz + note form state.
    setAnswers({});
    setQuizResult(null);
    setQuizError(null);
    setNoteText("");
    setNoteError(null);
    setConfirmDeleteId(null);

    loadPlayer(course.youtubeId, target.videoStartSeconds);
    try {
      window.history.replaceState(null, "", `/learn/${course.slug}?lesson=${id}`);
    } catch {
      // History updates are a nicety; playback continues either way.
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleComplete(next: boolean) {
    if (progressBusy) return;
    setProgressError(null);
    setProgressBusy(true);
    const previous = completed;
    const optimistic = new Set(completed);
    if (next) optimistic.add(lesson.id);
    else optimistic.delete(lesson.id);
    setCompleted(optimistic);

    const result = await apiRequest<{
      lessonId: string;
      completed: boolean;
      achievement: EarnedAchievement | null;
    }>("/api/progress", {
      method: "POST",
      body: { lessonId: lesson.id, completed: next },
    });
    setProgressBusy(false);
    if (!result.ok) {
      setCompleted(previous);
      if (result.status === 401) {
        goToLogin();
        return;
      }
      setProgressError(result.error);
      return;
    }
    // The API reports an achievement only on the request that unlocked it, so the
    // celebration appears exactly once per course. Undoing a lesson never removes it.
    if (result.data.achievement) {
      setAchievement(result.data.achievement);
      setCelebrationOpen(true);
    }
  }

  /* ───────────── Notes actions ───────────── */

  async function handleSaveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (noteBusy) return;
    const text = noteText.trim();
    if (!text) {
      setNoteError("Write a note first.");
      return;
    }
    setNoteError(null);
    setNoteBusy(true);

    const live = Math.floor(playerGetCurrentTime());
    const timestampSeconds = Math.max(0, live > 0 ? live : lesson.videoStartSeconds);

    const result = await apiRequest<{
      note: { id: string; lessonId: string; body: string; timestampSeconds: number; createdAt: string };
    }>("/api/notes", {
      method: "POST",
      body: { lessonId: lesson.id, body: text, timestampSeconds },
    });
    setNoteBusy(false);

    if (!result.ok) {
      if (result.status === 401) {
        goToLogin();
        return;
      }
      setNoteError(result.error);
      return;
    }

    const saved = result.data.note;
    setNotes((previous) => [
      {
        id: saved.id,
        lessonId: saved.lessonId,
        body: saved.body,
        timestampSeconds: saved.timestampSeconds,
        createdAt: saved.createdAt,
      },
      ...previous,
    ]);
    setNoteText("");
    setNoteFlash(`Note saved at ${formatClock(saved.timestampSeconds)}.`);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setNoteFlash(null), 4500);
  }

  async function handleDeleteNote(noteId: string) {
    if (deletingNoteId) return;
    setNoteError(null);
    setDeletingNoteId(noteId);
    const result = await apiRequest<{ ok: boolean }>("/api/notes", {
      method: "DELETE",
      body: { noteId },
    });
    setDeletingNoteId(null);
    if (!result.ok) {
      if (result.status === 401) {
        goToLogin();
        return;
      }
      if (result.status === 404) {
        setNotes((previous) => previous.filter((n) => n.id !== noteId));
        setConfirmDeleteId(null);
        return;
      }
      setNoteError(result.error);
      return;
    }
    setNotes((previous) => previous.filter((n) => n.id !== noteId));
    setConfirmDeleteId(null);
  }

  function seekToNote(seconds: number) {
    playerSeekAndPlay(seconds);
    scrollToPlayer();
  }

  function replayMoment(seconds: number) {
    playerSeekAndPlay(seconds);
    scrollToPlayer();
  }

  /* ───────────── Quiz actions ───────────── */

  const allAnswered = lesson.quiz.length > 0 && lesson.quiz.every((q) => typeof answers[q.id] === "number");

  async function handleSubmitQuiz() {
    if (quizBusy || !allAnswered || quizResult) return;
    setQuizError(null);
    setQuizBusy(true);
    const payload = lesson.quiz.map((q) => ({ questionId: q.id, selectedIndex: answers[q.id] }));
    const result = await apiRequest<QuizSubmission>("/api/quiz", {
      method: "POST",
      body: { lessonId: lesson.id, answers: payload },
    });
    setQuizBusy(false);
    if (!result.ok) {
      if (result.status === 401) {
        goToLogin();
        return;
      }
      setQuizError(result.error);
      return;
    }
    setQuizResult(result.data);
  }

  function resetQuiz() {
    setAnswers({});
    setQuizResult(null);
    setQuizError(null);
  }

  const tabButton = (key: Tab, label: string, icon: React.ReactNode, badge?: number) => {
    const active = tab === key;
    return (
      <button
        key={key}
        type="button"
        role="tab"
        id={`tab-${key}`}
        aria-selected={active}
        aria-controls={`panel-${key}`}
        tabIndex={active ? 0 : -1}
        onClick={() => setTab(key)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.84rem] font-semibold transition-all sm:px-4",
          active ? "bg-brand text-on-brand shadow-sm" : "text-ink-mute hover:text-ink",
        )}
      >
        {icon}
        {label}
        {typeof badge === "number" && badge > 0 && (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[0.68rem] font-bold leading-none",
              active ? "bg-on-brand/15 text-on-brand" : "bg-paper-2 text-ink-soft",
            )}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  const isGuide = course.source === "guide";

  return (
    <div className="min-h-dvh bg-paper">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2.5 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <Logo href="/dashboard" showWordmark={false} className="sm:hidden" />
          <Logo href="/dashboard" className="hidden sm:inline-flex" />
          <span className="hidden h-6 w-px shrink-0 bg-line md:block" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9rem] font-semibold text-ink">{course.title}</p>
            <p className="hidden truncate text-[0.76rem] text-ink-mute sm:block">
              {isGuide ? "Guide mode · " : ""}
              {course.channelTitle}
            </p>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-paper-2 ring-1 ring-line">
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-500"
                style={{ width: `${Math.max(percent, 2)}%` }}
              />
            </div>
            <span className="w-9 text-right text-[0.78rem] font-bold tabular-nums text-ink-soft">{percent}%</span>
          </div>

          <button
            type="button"
            onClick={() => setOutlineOpen(true)}
            aria-expanded={outlineOpen}
            aria-label="Open course outline"
            className="btn btn-secondary btn-sm !px-3 lg:hidden"
          >
            <ListChecks className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Lessons</span>
          </button>

          <Link href="/dashboard" className="btn btn-primary btn-sm hidden sm:inline-flex">
            <LayoutDashboard className="h-4 w-4" aria-hidden />
            Today
          </Link>
          <Link href="/dashboard" aria-label="Back to Today" className="btn btn-secondary btn-sm !px-3 sm:hidden">
            <LayoutDashboard className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-[1440px] px-4 pb-20 pt-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_392px]">
          {/* ───────────── Player column ───────────── */}
          <div className="min-w-0">
            <div id="lesson-player" className="scroll-mt-24">
              <div className="relative overflow-hidden rounded-[24px] border border-line bg-[#0b110d] shadow-lift">
                <div className="relative aspect-video w-full">
                  <div
                    ref={playerContainerRef}
                    className="absolute inset-0 h-full w-full [&>iframe]:absolute [&>iframe]:inset-0 [&>iframe]:h-full [&>iframe]:w-full [&>iframe]:border-0"
                  />

                  {!playerReady && !playerErrorMessage && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80">
                      <LoaderCircle className="h-7 w-7 animate-spin" aria-hidden />
                      <p className="text-[0.86rem] font-medium">Loading the lesson player…</p>
                    </div>
                  )}

                  {playerErrorMessage && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0b110d] px-6 text-center text-white">
                      <CircleAlert className="h-7 w-7 text-[#f0c674]" aria-hidden />
                      <p className="max-w-md text-[0.88rem] leading-relaxed text-white/80">{playerErrorMessage}</p>
                      <a
                        href={`https://www.youtube.com/watch?v=${course.youtubeId}&t=${Math.max(0, Math.floor(lesson.videoStartSeconds))}s`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-lime btn-sm"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                        Open on YouTube
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Lesson heading + controls */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[0.78rem] font-semibold text-ink-mute">
                <span className="eyebrow !text-[0.71rem]">
                  Lesson {currentIndex + 1} of {lessons.length}
                </span>
                <span aria-hidden>·</span>
                <span className="truncate text-ink-soft">{lesson.moduleTitle}</span>
                {skippedSet.has(lesson.id) && !isDone && (
                  <span className="chip border-transparent bg-peach text-on-peach">
                    <Target className="h-3 w-3" aria-hidden />
                    Skipped by placement
                  </span>
                )}
                {!course.isPublic && (
                  <span className="chip">
                    <Lock className="h-3 w-3" aria-hidden />
                    Private to you
                  </span>
                )}
              </div>

              <h1 className="mt-2 text-balance font-display text-[1.6rem] font-semibold leading-[1.08] tracking-[-0.028em] text-ink sm:text-[2rem]">
                {lesson.title}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.84rem] font-medium text-ink-mute">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {formatDuration(lesson.durationSeconds)} of video · starts at {formatClock(lesson.videoStartSeconds)}
                </span>
                {lesson.quiz.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5" aria-hidden />
                    {lesson.quiz.length} quiz {pluralize(lesson.quiz.length, "question")}
                  </span>
                )}
                {isDone && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-success">
                    <CircleCheck className="h-4 w-4" aria-hidden />
                    Completed
                  </span>
                )}
                {playerLessonEnded && !isDone && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    End of this lesson reached
                  </span>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {isDone ? (
                  <>
                    <span className="inline-flex items-center gap-2 rounded-full bg-success-bg px-4 py-2.5 text-[0.88rem] font-semibold text-success">
                      <CircleCheck className="h-4 w-4" aria-hidden />
                      Completed
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleComplete(false)}
                      disabled={progressBusy}
                      className="btn btn-ghost btn-sm"
                    >
                      Undo
                    </button>
                    {nextLesson ? (
                      <button type="button" onClick={() => goToLesson(nextLesson.id)} className="btn btn-primary">
                        Next lesson
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </button>
                    ) : courseComplete ? (
                      <>
                        <Link href="/dashboard" className="btn btn-primary">
                          <Trophy className="h-4 w-4" aria-hidden />
                          Course complete — back to Today
                        </Link>
                        {achievement && (
                          <button
                            type="button"
                            onClick={() => setCelebrationOpen(true)}
                            className="btn btn-secondary"
                          >
                            <Star className="h-4 w-4 fill-[#e7b84a] text-[#b98a1c]" aria-hidden />
                            View your trophy
                          </button>
                        )}
                      </>
                    ) : null}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleComplete(true)}
                    disabled={progressBusy}
                    className={cn("btn btn-primary", playerLessonEnded && "ring-4 ring-brand/20")}
                  >
                    {progressBusy ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Check className="h-4 w-4" aria-hidden />
                    )}
                    Mark lesson complete
                  </button>
                )}

                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => prevLesson && goToLesson(prevLesson.id)}
                    disabled={!prevLesson}
                    className="btn btn-secondary btn-sm !px-3"
                    aria-label={prevLesson ? `Previous lesson: ${prevLesson.title}` : "No previous lesson"}
                    title="Previous lesson"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    <span className="hidden xl:inline">Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => nextLesson && goToLesson(nextLesson.id)}
                    disabled={!nextLesson}
                    className="btn btn-secondary btn-sm !px-3"
                    aria-label={nextLesson ? `Next lesson: ${nextLesson.title}` : "No next lesson"}
                    title="Next lesson"
                  >
                    <span className="hidden xl:inline">Next</span>
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </div>

              {progressError && (
                <p role="alert" className="alert-error mt-3 flex items-start gap-2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  {progressError}
                </p>
              )}
            </div>

            {/* Materials card */}
            <div className="card mt-6 overflow-hidden shadow-soft">
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper-2/60 px-3 py-3 sm:px-4">
                <div
                  role="tablist"
                  aria-label="Lesson materials"
                  className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-line bg-card p-1 no-scrollbar"
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                    const order: Tab[] = ["notes", "mynotes", "quiz"];
                    const at = order.indexOf(tab);
                    const next = event.key === "ArrowRight" ? order[(at + 1) % order.length] : order[(at + order.length - 1) % order.length];
                    setTab(next);
                    document.getElementById(`tab-${next}`)?.focus();
                  }}
                >
                  {tabButton("notes", "Study notes", <BookOpen className="h-4 w-4" aria-hidden />)}
                  {tabButton(
                    "mynotes",
                    "My notes",
                    <NotebookPen className="h-4 w-4" aria-hidden />,
                    lessonNotes.length,
                  )}
                  {tabButton("quiz", "Quiz", <ListChecks className="h-4 w-4" aria-hidden />, lesson.quiz.length)}
                </div>
                <span className="ml-auto hidden text-[0.78rem] text-ink-mute xl:block">
                  {lesson.summary ? "Read, write, then check yourself." : ""}
                </span>
              </div>

              <div className="p-5 md:p-7">
                {/* ───── Study notes ───── */}
                {tab === "notes" && (
                  <div role="tabpanel" id="panel-notes" aria-labelledby="tab-notes" className="animate-fade-in">
                    {lesson.summary && (
                      <p className="text-pretty text-[1.02rem] font-medium leading-relaxed text-ink">
                        {lesson.summary}
                      </p>
                    )}

                    {lesson.notes.keyPoints.length > 0 && (
                      <div className="mt-6">
                        <h3 className="flex items-center gap-2 font-display text-[1.05rem] font-semibold tracking-[-0.01em] text-ink">
                          <Sparkles className="h-4 w-4 text-brand" aria-hidden />
                          Key points
                        </h3>
                        <ul className="mt-3.5 grid gap-2.5">
                          {lesson.notes.keyPoints.map((point, index) => (
                            <li
                              key={`${index}-${point.slice(0, 24)}`}
                              className="flex items-start gap-3 rounded-2xl border border-line bg-paper px-4 py-3"
                            >
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime text-on-lime">
                                <Check className="h-3 w-3" aria-hidden />
                              </span>
                              <span className="text-[0.94rem] leading-relaxed text-ink-soft">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {lesson.notes.keyTerms && lesson.notes.keyTerms.length > 0 && (
                      <div className="mt-6">
                        <h3 className="font-display text-[1.05rem] font-semibold tracking-[-0.01em] text-ink">
                          Key terms
                        </h3>
                        <dl className="mt-3.5 grid gap-3 sm:grid-cols-2">
                          {lesson.notes.keyTerms.map((term) => (
                            <div key={term.term} className="rounded-2xl border border-line bg-paper p-4">
                              <dt className="text-[0.93rem] font-semibold text-ink">{term.term}</dt>
                              <dd className="mt-1 text-[0.86rem] leading-relaxed text-ink-soft">{term.definition}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}

                    {lesson.notes.takeaway && (
                      <div className="mt-6 flex items-start gap-3 rounded-2xl bg-peach/75 p-4 text-on-peach">
                        <Target className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        <p className="text-[0.92rem] leading-relaxed">
                          <strong className="font-semibold">Takeaway: </strong>
                          {lesson.notes.takeaway}
                        </p>
                      </div>
                    )}

                    {lesson.quiz.length === 0 && (
                      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-paper p-4 text-[0.88rem] leading-relaxed text-ink-soft">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                        <p>
                          {isGuide
                            ? "This guide-mode lesson has an outline instead of AI-written notes. Watch the segment, then capture your own summary in My notes."
                            : "This lesson doesn’t have quiz questions. Writing a short summary in My notes is a great way to make it stick."}
                        </p>
                      </div>
                    )}

                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                      <p className="text-[0.8rem] text-ink-mute">
                        Study notes are a companion to the video, not a replacement for it.
                      </p>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setTab("mynotes")} className="btn btn-secondary btn-sm">
                          <NotebookPen className="h-3.5 w-3.5" aria-hidden />
                          Add a note
                        </button>
                        {lesson.quiz.length > 0 && (
                          <button type="button" onClick={() => setTab("quiz")} className="btn btn-primary btn-sm">
                            <ListChecks className="h-3.5 w-3.5" aria-hidden />
                            Take the quiz
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ───── My notes ───── */}
                {tab === "mynotes" && (
                  <div role="tabpanel" id="panel-mynotes" aria-labelledby="tab-mynotes" className="animate-fade-in">
                    <form onSubmit={handleSaveNote} noValidate>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="lesson-note" className="text-[0.95rem] font-semibold text-ink">
                          Add a note at this moment
                        </label>
                        <PlayerClock
                          getTime={playerGetCurrentTime}
                          playing={playerPlaying}
                          active={playerReady}
                          fallback={lesson.videoStartSeconds}
                        />
                      </div>
                      <textarea
                        id="lesson-note"
                        value={noteText}
                        onChange={(event) => {
                          setNoteText(event.target.value);
                          if (noteError) setNoteError(null);
                        }}
                        rows={3}
                        maxLength={4000}
                        placeholder="What do you want to remember from this moment? A definition, an example, something to try later…"
                        aria-describedby="lesson-note-help"
                        className="text-input mt-3 resize-y !rounded-2xl !leading-relaxed"
                      />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p id="lesson-note-help" className="text-[0.78rem] leading-snug text-ink-mute">
                          Saved with the current video time — press play, pause where it matters, then save.
                        </p>
                        <span className="text-[0.74rem] font-medium tabular-nums text-ink-mute">
                          {noteText.length} / 4000
                        </span>
                      </div>

                      {noteError && (
                        <p role="alert" className="alert-error mt-3 flex items-start gap-2">
                          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                          {noteError}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <button
                          type="submit"
                          disabled={noteBusy || noteText.trim().length === 0}
                          className="btn btn-primary btn-sm"
                        >
                          {noteBusy ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />
                          ) : (
                            <NotebookPen className="h-3.5 w-3.5" aria-hidden />
                          )}
                          {noteBusy ? "Saving…" : "Save note"}
                        </button>
                        <span role="status" aria-live="polite" className="text-[0.84rem] font-medium text-success">
                          {noteFlash && (
                            <span className="inline-flex items-center gap-1.5">
                              <CircleCheck className="h-4 w-4" aria-hidden />
                              {noteFlash}
                            </span>
                          )}
                        </span>
                      </div>
                    </form>

                    <div className="mt-7 border-t border-line pt-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-display text-[1.05rem] font-semibold tracking-[-0.01em] text-ink">
                          Notes on this lesson
                        </h3>
                        <span className="text-[0.78rem] font-semibold text-ink-mute">
                          {lessonNotes.length} {pluralize(lessonNotes.length, "note")}
                        </span>
                      </div>

                      {lessonNotes.length === 0 ? (
                        <div className="mt-3.5 flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-paper px-5 py-8 text-center">
                          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper-2 text-ink-mute">
                            <NotebookPen className="h-5 w-5" aria-hidden />
                          </span>
                          <p className="mt-3 text-[0.94rem] font-semibold text-ink">No notes on this lesson yet.</p>
                          <p className="mt-1 max-w-sm text-[0.84rem] leading-relaxed text-ink-soft">
                            Add your first thought above. Future you will be glad you did — revision takes minutes when
                            notes point to the exact second.
                          </p>
                        </div>
                      ) : (
                        <ul className="mt-3.5 space-y-3">
                          {lessonNotes.map((note) => {
                            const confirming = confirmDeleteId === note.id;
                            const deleting = deletingNoteId === note.id;
                            return (
                              <li key={note.id} className="rounded-2xl border border-line bg-paper p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => seekToNote(note.timestampSeconds)}
                                      title="Jump to this moment in the video"
                                      className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[0.76rem] font-semibold text-on-brand transition-colors hover:bg-brand-hover"
                                    >
                                      <Play className="h-3 w-3 fill-current" aria-hidden />
                                      {formatClock(note.timestampSeconds)}
                                    </button>
                                    <span className="text-[0.76rem] text-ink-mute" title={formatDate(note.createdAt)}>
                                      {formatRelative(note.createdAt)}
                                    </span>
                                  </div>

                                  {confirming ? (
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[0.78rem] font-medium text-ink-soft">Delete?</span>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteNote(note.id)}
                                        disabled={deleting}
                                        className="inline-flex items-center gap-1 rounded-full bg-danger px-2.5 py-1 text-[0.76rem] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                                      >
                                        {deleting && <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden />}
                                        Delete
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        disabled={deleting}
                                        className="rounded-full border border-line px-2.5 py-1 text-[0.76rem] font-semibold text-ink-soft hover:bg-card disabled:opacity-60"
                                      >
                                        Keep
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(note.id)}
                                      aria-label="Delete this note"
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-danger-bg hover:text-danger"
                                    >
                                      <Trash2 className="h-4 w-4" aria-hidden />
                                    </button>
                                  )}
                                </div>
                                <p className="mt-2.5 whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-ink">
                                  {note.body}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {/* ───── Quiz ───── */}
                {tab === "quiz" && (
                  <div role="tabpanel" id="panel-quiz" aria-labelledby="tab-quiz" className="animate-fade-in">
                    {lesson.quiz.length === 0 ? (
                      <div className="flex flex-col items-center py-6 text-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-2 text-ink-mute">
                          <ListChecks className="h-5 w-5" aria-hidden />
                        </span>
                        <h3 className="mt-4 font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">
                          No quiz on this lesson.
                        </h3>
                        <p className="mt-2 max-w-md text-[0.92rem] leading-relaxed text-ink-soft">
                          {isGuide
                            ? "This course was built in guide mode, so no quiz questions were invented for it. Summarise the lesson in your own words in My notes instead."
                            : "This lesson doesn’t include quiz questions. Writing a short summary in My notes is a great way to check your own understanding."}
                        </p>
                        <button type="button" onClick={() => setTab("mynotes")} className="btn btn-secondary btn-sm mt-5">
                          <NotebookPen className="h-3.5 w-3.5" aria-hidden />
                          Write a note instead
                        </button>
                      </div>
                    ) : quizResult ? (
                      <div>
                        {/* Score */}
                        <div
                          className={cn(
                            "flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between",
                            quizResult.passed ? "bg-success-bg text-success" : "bg-peach text-on-peach",
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              className={cn(
                                "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                                quizResult.passed ? "bg-success text-white" : "bg-on-peach text-peach",
                              )}
                            >
                              {quizResult.passed ? (
                                <Trophy className="h-5 w-5" aria-hidden />
                              ) : (
                                <RotateCcw className="h-5 w-5" aria-hidden />
                              )}
                            </span>
                            <div>
                              <h3 className="font-display text-[1.3rem] font-semibold leading-tight tracking-[-0.02em]">
                                {quizResult.passed
                                  ? quizResult.score === quizResult.total
                                    ? "Perfect — that stuck."
                                    : "Nice work — that mostly stuck."
                                  : "Not quite yet — worth a quick rewatch."}
                              </h3>
                              <p className="mt-1 text-[0.9rem] opacity-90">
                                You got {quizResult.score} of {quizResult.total} right.
                                {quizResult.passed
                                  ? isDone
                                    ? " Keep going whenever you’re ready."
                                    : " Mark the lesson complete when you’re ready."
                                  : " Replay the moments below, then try again — no penalty."}
                              </p>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "w-fit shrink-0 rounded-full px-4 py-2 font-display text-[1.15rem] font-bold tabular-nums",
                              quizResult.passed ? "bg-success text-white" : "bg-on-peach text-peach",
                            )}
                          >
                            {quizResult.score} / {quizResult.total}
                          </span>
                        </div>

                        {/* Per-question results */}
                        <ol className="mt-5 space-y-4">
                          {lesson.quiz.map((question, qi) => {
                            const result = quizResult.results.find((r) => r.questionId === question.id);
                            if (!result) return null;
                            return (
                              <li key={question.id} className="rounded-2xl border border-line bg-paper p-4 md:p-5">
                                <div className="flex items-start gap-3">
                                  <span
                                    className={cn(
                                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white",
                                      result.isCorrect ? "bg-success" : "bg-danger",
                                    )}
                                  >
                                    {result.isCorrect ? (
                                      <Check className="h-3.5 w-3.5" aria-hidden />
                                    ) : (
                                      <X className="h-3.5 w-3.5" aria-hidden />
                                    )}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[0.72rem] font-bold uppercase tracking-[0.1em] text-ink-mute">
                                      Question {qi + 1} · {result.isCorrect ? "Correct" : "Not quite"}
                                    </p>
                                    <p className="mt-1 text-[0.97rem] font-semibold leading-snug text-ink">
                                      {question.prompt}
                                    </p>
                                  </div>
                                </div>

                                <ul className="mt-3.5 grid gap-2">
                                  {question.options.map((option, oi) => {
                                    const isCorrectOption = oi === result.correctIndex;
                                    const isSelectedWrong = oi === result.selectedIndex && !result.isCorrect;
                                    return (
                                      <li
                                        key={option}
                                        className={cn(
                                          "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[0.9rem]",
                                          isCorrectOption && "border-success/45 bg-success-bg font-medium text-success",
                                          isSelectedWrong && "border-danger/40 bg-danger-bg font-medium text-danger",
                                          !isCorrectOption && !isSelectedWrong && "border-line bg-card text-ink-mute",
                                        )}
                                      >
                                        <span className="flex min-w-0 items-start gap-2.5">
                                          <span className="mt-px text-[0.74rem] font-bold opacity-70">
                                            {OPTION_LETTERS[oi] ?? oi + 1}
                                          </span>
                                          <span className="min-w-0 break-words">{option}</span>
                                        </span>
                                        {isCorrectOption && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                                        {isSelectedWrong && (
                                          <span className="shrink-0 text-[0.72rem] font-semibold">Your answer</span>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>

                                {result.explanation && (
                                  <div className="mt-3.5 rounded-xl bg-card px-3.5 py-3 text-[0.88rem] leading-relaxed text-ink-soft ring-1 ring-line">
                                    <strong className="font-semibold text-ink">Why: </strong>
                                    {result.explanation}
                                  </div>
                                )}

                                {result.timestampSeconds > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => replayMoment(result.timestampSeconds)}
                                    className="btn btn-primary btn-sm mt-3.5"
                                  >
                                    <Play className="h-3 w-3 fill-current" aria-hidden />
                                    Replay the moment · {formatClock(result.timestampSeconds)}
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ol>

                        <div className="mt-5 flex flex-wrap items-center gap-2.5">
                          <button type="button" onClick={resetQuiz} className="btn btn-secondary btn-sm">
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                            Try again
                          </button>
                          {!quizResult.passed && (
                            <p className="text-[0.82rem] text-ink-mute">
                              Mistakes are the point — replaying the moment is how it sticks.
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="eyebrow">
                              <ListChecks className="h-3.5 w-3.5 text-brand" aria-hidden />
                              Recall check
                            </p>
                            <h3 className="mt-1.5 font-display text-[1.3rem] font-semibold tracking-[-0.02em] text-ink">
                              Did that stick?
                            </h3>
                            <p className="mt-1 text-[0.9rem] leading-relaxed text-ink-soft">
                              Pick the best answer for each question. Answers are checked on the server, and you can
                              retake this as often as you like.
                            </p>
                          </div>
                          <span className="chip">
                            {lesson.quiz.length} {pluralize(lesson.quiz.length, "question")}
                          </span>
                        </div>

                        <div className="mt-5 space-y-4">
                          {lesson.quiz.map((question, qi) => {
                            const selected = answers[question.id];
                            return (
                              <div
                                key={question.id}
                                role="group"
                                aria-labelledby={`quiz-prompt-${question.id}`}
                                className="rounded-2xl border border-line bg-paper p-4 md:p-5"
                              >
                                <p
                                  id={`quiz-prompt-${question.id}`}
                                  className="text-[0.97rem] font-semibold leading-snug text-ink"
                                >
                                  <span className="mr-1.5 text-ink-mute">{qi + 1}.</span>
                                  {question.prompt}
                                </p>
                                <div className="mt-3.5 grid gap-2">
                                  {question.options.map((option, oi) => {
                                    const active = selected === oi;
                                    return (
                                      <label
                                        key={option}
                                        className={cn(
                                          "flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[0.92rem] transition-all",
                                          active
                                            ? "border-brand bg-lime/70 font-medium text-ink shadow-sm ring-1 ring-brand/25"
                                            : "border-line bg-card text-ink-soft hover:border-line-strong hover:text-ink",
                                        )}
                                      >
                                        <input
                                          type="radio"
                                          name={`quiz-${question.id}`}
                                          value={oi}
                                          checked={active}
                                          onChange={() =>
                                            setAnswers((previous) => ({ ...previous, [question.id]: oi }))
                                          }
                                          className="sr-only"
                                        />
                                        <span
                                          className={cn(
                                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-bold",
                                            active ? "bg-brand text-on-brand" : "bg-paper-2 text-ink-mute",
                                          )}
                                          aria-hidden
                                        >
                                          {OPTION_LETTERS[oi] ?? oi + 1}
                                        </span>
                                        <span className="min-w-0 break-words">{option}</span>
                                        {active && <Check className="ml-auto h-4 w-4 shrink-0 text-brand" aria-hidden />}
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {quizError && (
                          <p role="alert" className="alert-error mt-4 flex items-start gap-2">
                            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                            {quizError}
                          </p>
                        )}

                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={handleSubmitQuiz}
                            disabled={!allAnswered || quizBusy}
                            className="btn btn-primary"
                          >
                            {quizBusy ? (
                              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                            ) : (
                              <ListChecks className="h-4 w-4" aria-hidden />
                            )}
                            {quizBusy ? "Checking your answers…" : "Check my answers"}
                          </button>
                          <p className="text-[0.82rem] text-ink-mute" aria-live="polite">
                            {allAnswered
                              ? "Ready when you are."
                              : `Answer all ${lesson.quiz.length} ${pluralize(lesson.quiz.length, "question")} to check yourself.`}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <p className="mt-5 text-center text-[0.78rem] leading-relaxed text-ink-mute lg:hidden">
              Videos stay on YouTube and belong to their creators. PlayToCourse adds the lessons, notes and plan.
            </p>
          </div>

          {/* ───────────── Desktop outline ───────────── */}
          <aside className="hidden lg:sticky lg:top-[88px] lg:block">
            <div className="card flex max-h-[calc(100dvh-7.5rem)] flex-col overflow-hidden shadow-soft">
              <CourseOutline
                course={course}
                modules={modules}
                lessons={lessons}
                currentId={lesson.id}
                completed={completed}
                skipped={skippedSet}
                activeCount={activeLessons.length}
                completedCount={completedActiveCount}
                percent={percent}
                courseComplete={courseComplete}
                hasPlacement={hasPlacement}
                placementCount={placementCount}
                achievement={achievement}
                onCelebrate={() => setCelebrationOpen(true)}
                onSelect={goToLesson}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* ───────────── Mobile outline drawer ───────────── */}
      {outlineOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Course outline">
          <button
            type="button"
            aria-label="Close course outline"
            onClick={() => setOutlineOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-[var(--scrim)] backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 right-0 flex w-[380px] max-w-[92vw] animate-slide-up flex-col border-l border-line bg-card shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="font-display text-[1.05rem] font-semibold tracking-[-0.015em] text-ink">
                Lessons
              </span>
              <button
                type="button"
                onClick={() => setOutlineOpen(false)}
                aria-label="Close course outline"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-soft transition-colors hover:bg-paper-2 hover:text-ink"
              >
                <X className="h-[18px] w-[18px]" aria-hidden />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <CourseOutline
                course={course}
                modules={modules}
                lessons={lessons}
                currentId={lesson.id}
                completed={completed}
                skipped={skippedSet}
                activeCount={activeLessons.length}
                completedCount={completedActiveCount}
                percent={percent}
                courseComplete={courseComplete}
                hasPlacement={hasPlacement}
                placementCount={placementCount}
                achievement={achievement}
                onCelebrate={() => setCelebrationOpen(true)}
                onSelect={goToLesson}
              />
            </div>
          </div>
        </div>
      )}

      {/* ───────────── Achievement celebration ───────────── */}
      {celebrationOpen && achievement && (
        <AchievementCelebration achievement={achievement} onClose={() => setCelebrationOpen(false)} />
      )}
    </div>
  );
}

/* ───────────────────────────── Player clock ───────────────────────────── */

function PlayerClock({
  getTime,
  playing,
  active,
  fallback,
}: {
  getTime: () => number;
  playing: boolean;
  active: boolean;
  fallback: number;
}) {
  const [time, setTime] = useState<number | null>(null);

  useEffect(() => {
    function tick() {
      const value = getTime();
      setTime(value > 0 ? value : null);
    }
    tick();
    if (!playing) return;
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [getTime, playing, active]);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-[0.78rem] font-semibold tabular-nums text-ink-soft">
      <Clock className="h-3.5 w-3.5 text-brand" aria-hidden />
      Pins at {formatClock(time ?? fallback)}
    </span>
  );
}

/* ───────────────────────────── Course outline ───────────────────────────── */

function CourseOutline({
  course,
  modules,
  lessons,
  currentId,
  completed,
  skipped,
  activeCount,
  completedCount,
  percent,
  courseComplete,
  hasPlacement,
  placementCount,
  achievement,
  onCelebrate,
  onSelect,
}: {
  course: LearnPlayerCourse;
  modules: { id: string; title: string }[];
  lessons: LearnPlayerLesson[];
  currentId: string;
  completed: Set<string>;
  skipped: Set<string>;
  activeCount: number;
  completedCount: number;
  percent: number;
  courseComplete: boolean;
  hasPlacement: boolean;
  placementCount: number;
  achievement: EarnedAchievement | null;
  onCelebrate: () => void;
  onSelect: (id: string) => void;
}) {
  const skippedCount = lessons.filter((l) => skipped.has(l.id) && !completed.has(l.id)).length;
  return (
    <>
      <div className="border-b border-line px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[1.12rem] font-semibold tracking-[-0.015em] text-ink">Course outline</h2>
          <span className="rounded-full bg-lime px-2.5 py-1 text-[0.74rem] font-bold tabular-nums text-on-lime">
            {percent}%
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-2">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", courseComplete ? "bg-success" : "bg-brand")}
            style={{ width: `${Math.max(percent, 2)}%` }}
          />
        </div>
        <p className="mt-2 text-[0.78rem] text-ink-mute">
          {completedCount} of {activeCount} {pluralize(activeCount, "lesson")} complete
          {skippedCount > 0 && ` · ${skippedCount} skipped by placement`}
        </p>
        {achievement ? (
          <button
            type="button"
            onClick={onCelebrate}
            className="mt-3 flex w-full items-start gap-2.5 rounded-2xl border border-[#e2bf62] bg-gradient-to-br from-[#fff8e3] to-[#f6e6b4] px-3 py-2.5 text-left text-[#4d380c] shadow-[0_10px_24px_-16px_rgba(120,88,16,0.55)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3c969] text-[#4a3408] shadow-inner">
              <Trophy className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="text-[0.84rem] font-bold leading-none">Trophy earned</span>
                <span
                  className="inline-flex items-center gap-0.5"
                  role="img"
                  aria-label={`${achievement.stars} of ${achievement.stars} stars earned`}
                >
                  {Array.from({ length: achievement.stars }, (_, index) => (
                    <Star key={index} className="h-3.5 w-3.5 fill-[#d99a1c] text-[#d99a1c]" aria-hidden />
                  ))}
                </span>
              </span>
              <span className="mt-1 block text-[0.77rem] leading-snug text-[#6b521a]">{achievement.note}</span>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[0.76rem] font-semibold underline decoration-[#4d380c]/35 underline-offset-2">
                View your trophy
              </span>
            </span>
          </button>
        ) : (
          courseComplete && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-success-bg px-3 py-2.5 text-[0.83rem] font-medium leading-snug text-success">
              <Trophy className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>You finished this course. Every lesson is complete or already known.</span>
            </div>
          )
        )}
      </div>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {modules.map((module, moduleIndex) => {
          const list = lessons.filter((l) => l.moduleId === module.id);
          if (list.length === 0) return null;
          return (
            <div key={module.id} className="mb-3 last:mb-0">
              <p className="px-2 pb-1.5 pt-1 text-[0.68rem] font-bold uppercase tracking-[0.11em] text-ink-mute">
                Module {moduleIndex + 1} · {module.title}
              </p>
              <ul className="space-y-0.5">
                {list.map((item) => {
                  const active = item.id === currentId;
                  const done = completed.has(item.id);
                  const isSkipped = skipped.has(item.id) && !done;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(item.id)}
                        aria-current={active ? "true" : undefined}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors",
                          active
                            ? "border-brand/30 bg-lime/70"
                            : "border-transparent hover:border-line hover:bg-paper-2",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-bold",
                            done
                              ? "bg-success-bg text-success"
                              : isSkipped
                                ? "border border-dashed border-line-strong bg-card text-ink-mute"
                                : active
                                  ? "bg-brand text-on-brand"
                                  : "bg-paper-2 text-ink-soft",
                          )}
                          aria-hidden
                        >
                          {done ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : isSkipped ? (
                            <Target className="h-3 w-3" />
                          ) : active ? (
                            <Play className="h-3 w-3 fill-current" />
                          ) : (
                            item.position + 1
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block text-[0.87rem] font-semibold leading-snug",
                              active ? "text-ink" : "text-ink-soft",
                              isSkipped && !active && "line-through decoration-ink-mute/40",
                            )}
                          >
                            {item.title}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.72rem] font-medium text-ink-mute">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" aria-hidden />
                              {formatDuration(item.durationSeconds)}
                            </span>
                            {item.quiz.length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <ListChecks className="h-3 w-3" aria-hidden />
                                {item.quiz.length}
                              </span>
                            )}
                            {isSkipped && <span>Skipped · known</span>}
                            {done && <span className="text-success">Completed</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-line p-3">
        {hasPlacement && (
          <Link
            href={`/learn/${course.slug}/placement`}
            className="flex items-start gap-2.5 rounded-2xl bg-paper-2 px-3.5 py-3 transition-colors hover:bg-lime/60"
          >
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
            <span className="min-w-0">
              <span className="block text-[0.84rem] font-semibold text-ink">
                {skippedCount > 0 ? "Retake the placement check" : "Already know some of this?"}
              </span>
              <span className="mt-0.5 block text-[0.78rem] leading-snug text-ink-mute">
                {skippedCount > 0
                  ? `${skippedCount} ${pluralize(skippedCount, "lesson")} skipped. Update your plan any time.`
                  : `${placementCount} quick ${pluralize(placementCount, "question")} to skip what you already know.`}
              </span>
            </span>
          </Link>
        )}
        <div className="flex items-center gap-1">
          <Link href={`/courses/${course.slug}`} className="btn btn-ghost btn-sm flex-1">
            Course details
          </Link>
          <Link href="/dashboard" className="btn btn-ghost btn-sm flex-1">
            Back to Today
          </Link>
        </div>
      </div>
    </>
  );
}
