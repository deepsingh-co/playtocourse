"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  Info,
  ListChecks,
  LoaderCircle,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import type { EarnedAchievement } from "@/components/learn/achievement-celebration";
import { apiRequest } from "@/lib/client-api";
import { cn, formatDate, pluralize } from "@/lib/utils";

export type PlacementQuestion = { id: string; prompt: string; options: string[] };

type PlacementResultItem = {
  questionId: string;
  lessonId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
};

type PlacementSubmission = {
  score: number;
  total: number;
  results: PlacementResultItem[];
  skippedLessonIds: string[];
  nextLessonId: string | null;
  achievement: EarnedAchievement | null;
};

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

export function PlacementTest({
  course,
  questions,
  alreadySkippedIds,
  lessonTitles,
  completedLessonIds,
}: {
  course: { slug: string; title: string; channelTitle: string };
  questions: PlacementQuestion[];
  alreadySkippedIds: string[];
  lessonTitles: Record<string, string>;
  completedLessonIds: string[];
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PlacementSubmission | null>(null);

  const total = questions.length;
  const question = questions[Math.min(index, Math.max(total - 1, 0))];
  const answeredCount = useMemo(
    () => questions.filter((q) => typeof answers[q.id] === "number").length,
    [questions, answers],
  );
  const allAnswered = total > 0 && answeredCount === total;
  const isLast = index === total - 1;
  const currentAnswer = question ? answers[question.id] : undefined;

  function selectAnswer(optionIndex: number) {
    if (!question || result) return;
    setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }));
    if (error) setError(null);
  }

  function goNext() {
    if (isLast) return;
    setIndex((current) => Math.min(current + 1, total - 1));
  }

  function goBack() {
    setIndex((current) => Math.max(current - 1, 0));
  }

  async function handleSubmit() {
    if (busy || !allAnswered || result) return;
    setError(null);
    setBusy(true);

    const payload = questions.map((q) => ({ questionId: q.id, selectedIndex: answers[q.id] }));
    const response = await apiRequest<PlacementSubmission>("/api/placement", {
      method: "POST",
      body: { courseSlug: course.slug, answers: payload },
    });
    setBusy(false);

    if (!response.ok) {
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/learn/${course.slug}/placement`)}`);
        return;
      }
      setError(response.error);
      return;
    }

    setResult(response.data);
  }

  function retake() {
    setResult(null);
    setAnswers({});
    setIndex(0);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const topBar = (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Logo href="/dashboard" showWordmark={false} className="sm:hidden" />
        <Logo href="/dashboard" className="hidden sm:inline-flex" />
        <span className="hidden h-6 w-px shrink-0 bg-line md:block" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9rem] font-semibold text-ink">{course.title}</p>
          <p className="hidden truncate text-[0.76rem] text-ink-mute sm:block">Placement check · {course.channelTitle}</p>
        </div>
        <Link href={`/learn/${course.slug}`} className="btn btn-secondary btn-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to course
        </Link>
      </div>
    </header>
  );

  if (total === 0) {
    return (
      <div className="min-h-dvh bg-paper">
        {topBar}
        <main id="main" className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime text-on-lime">
            <Target className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-[1.8rem] font-semibold tracking-[-0.025em] text-ink">
            No placement check for this course.
          </h1>
          <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">
            This course doesn’t have placement questions yet, so everyone starts from lesson one. Jump straight in.
          </p>
          <Link href={`/learn/${course.slug}`} className="btn btn-primary mt-6">
            <Play className="h-4 w-4 fill-current" aria-hidden />
            Open the course
          </Link>
        </main>
      </div>
    );
  }

  /* ───────────────────────────── Results ───────────────────────────── */

  if (result) {
    const newlySkipped = result.skippedLessonIds.filter((id) => !alreadySkippedIds.includes(id));
    const skippedTitles = result.skippedLessonIds
      .map((id) => ({ id, title: lessonTitles[id] }))
      .filter((item): item is { id: string; title: string } => Boolean(item.title));
    const activeLessonCount = Math.max(Object.keys(lessonTitles).length - result.skippedLessonIds.length, 0);
    const finishedWithTrophy = Boolean(result.achievement);
    const allKnown = activeLessonCount === 0 && result.total > 0 && !finishedWithTrophy;
    const startHref = result.nextLessonId
      ? `/learn/${course.slug}?lesson=${result.nextLessonId}`
      : `/learn/${course.slug}`;
    const resultById = new Map(result.results.map((r) => [r.questionId, r]));

    return (
      <div className="min-h-dvh bg-paper">
        {topBar}
        <main id="main" className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
          <div className="animate-fade-up">
            <p className="eyebrow">
              <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
              Placement results
            </p>
            <h1 className="mt-2.5 text-balance font-display text-[2rem] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[2.4rem]">
              {finishedWithTrophy ? (
                <>
                  That’s a finish —{" "}
                  <span className="font-serif text-[1.07em] font-normal italic text-brand">trophy earned.</span>
                </>
              ) : allKnown ? (
                <>
                  You already know this{" "}
                  <span className="font-serif text-[1.07em] font-normal italic text-brand">whole course.</span>
                </>
              ) : result.score === 0 ? (
                <>
                  A clean start —{" "}
                  <span className="font-serif text-[1.07em] font-normal italic text-brand">lesson one it is.</span>
                </>
              ) : (
                <>
                  You can skip{" "}
                  <span className="font-serif text-[1.07em] font-normal italic text-brand">
                    {skippedTitles.length} {pluralize(skippedTitles.length, "lesson")}.
                  </span>
                </>
              )}
            </h1>
            <p className="mt-3 max-w-2xl text-[0.98rem] leading-relaxed text-ink-soft">
              You got <strong className="font-semibold text-ink">{result.score} of {result.total}</strong> placement{" "}
              {pluralize(result.total, "question")} right. Every lesson matched to a correct answer is now marked as
              known and left out of your daily plan — you can still open it any time.
            </p>
          </div>

          {/* Score strip */}
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <p className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Score</p>
              <p className="mt-2 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-ink">
                {result.score}
                <span className="text-[1.1rem] font-medium text-ink-mute"> / {result.total}</span>
              </p>
            </div>
            <div className="card p-5">
              <p className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Lessons skipped</p>
              <p className="mt-2 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-brand">
                {skippedTitles.length}
              </p>
              {newlySkipped.length > 0 && (
                <p className="mt-2 text-[0.78rem] font-medium text-ink-mute">
                  {newlySkipped.length} new from this check
                </p>
              )}
            </div>
            <div className="card p-5">
              <p className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Your plan now</p>
              <p className="mt-2 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-ink">
                {activeLessonCount}
                <span className="text-[1.1rem] font-medium text-ink-mute"> {pluralize(activeLessonCount, "lesson")}</span>
              </p>
              {result.nextLessonId && lessonTitles[result.nextLessonId] && (
                <p className="mt-2 line-clamp-1 text-[0.78rem] font-medium text-ink-mute">
                  Next: {lessonTitles[result.nextLessonId]}
                </p>
              )}
            </div>
          </div>

          {/* Skipped lessons */}
          {skippedTitles.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-[1.3rem] font-semibold tracking-[-0.02em] text-ink">
                Marked as known
              </h2>
              <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                {skippedTitles.map((item) => {
                  const done = completedLessonIds.includes(item.id);
                  const isNew = newlySkipped.includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3"
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                          done ? "bg-success-bg text-success" : "bg-peach text-on-peach",
                        )}
                      >
                        {done ? <CircleCheck className="h-4 w-4" aria-hidden /> : <Target className="h-3.5 w-3.5" aria-hidden />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.9rem] font-semibold text-ink">{item.title}</span>
                        <span className="text-[0.76rem] text-ink-mute">
                          {done ? "Already completed" : isNew ? "Newly skipped" : "Skipped in an earlier check"}
                        </span>
                      </span>
                      <Link
                        href={`/learn/${course.slug}?lesson=${item.id}`}
                        className="shrink-0 text-[0.8rem] font-semibold text-brand link-underline"
                      >
                        Watch anyway
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Achievement unlocked by finishing through placement */}
          {result.achievement && (
            <section
              aria-label="Achievement unlocked"
              className="mt-7 flex flex-col gap-4 rounded-[24px] border border-[#e2bf62] bg-gradient-to-br from-[#fff8e3] to-[#f6e6b4] p-5 text-[#4d380c] shadow-[0_18px_36px_-24px_rgba(120,88,16,0.6)] sm:flex-row sm:items-center sm:p-6"
            >
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6fadf] via-[#dde8b4] to-[#b8c85e] text-[#26330f] shadow-inner ring-4 ring-white/50">
                <Trophy className="h-8 w-8" strokeWidth={1.8} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-[#8a6512]">
                  Achievement unlocked
                </p>
                <h2 className="mt-1 text-balance font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.02em]">
                  You finished {result.achievement.courseTitle}!
                </h2>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed text-[#5c4515]">{result.achievement.note}</p>
                <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8rem] font-semibold text-[#6b521a]">
                  <span
                    className="inline-flex items-center gap-0.5"
                    role="img"
                    aria-label={`${result.achievement.stars} of ${result.achievement.stars} stars earned`}
                  >
                    {Array.from({ length: result.achievement.stars }, (_, index) => (
                      <Star key={index} className="h-4 w-4 fill-[#d99a1c] text-[#d99a1c]" aria-hidden />
                    ))}
                  </span>
                  <span aria-hidden>·</span>
                  <span>Trophy earned {formatDate(result.achievement.completedAt)} · saved to your shelf</span>
                </p>
              </div>
            </section>
          )}

          {/* CTA */}
          <div className="mt-8 flex flex-col gap-3 rounded-[24px] bg-[#1b2a14] p-6 text-[#f3f5e7] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#b8c85e]/20 text-[#dde8b4]">
                {finishedWithTrophy || allKnown ? (
                  <Trophy className="h-5 w-5" aria-hidden />
                ) : (
                  <Play className="h-5 w-5 fill-current" aria-hidden />
                )}
              </span>
              <div>
                <p className="font-display text-[1.15rem] font-semibold tracking-[-0.015em]">
                  {finishedWithTrophy
                    ? "You finished the course — trophy earned."
                    : allKnown
                      ? "Nothing left to study — nice."
                      : "Ready when you are."}
                </p>
                <p className="mt-0.5 text-[0.86rem] leading-relaxed text-[#f3f5e7]/70">
                  {finishedWithTrophy
                    ? "Your placement answers cleared the remaining lessons. The trophy, stars and note are waiting on your shelf."
                    : allKnown
                      ? "Every lesson in this course is already marked as known. You can still review any lesson you like."
                      : "Your plan now starts at the first lesson you haven’t shown you know."}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Link href={startHref} className="btn btn-lime">
                {finishedWithTrophy || allKnown ? "Review the course" : "Start my plan"}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>

          {/* Review */}
          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[1.3rem] font-semibold tracking-[-0.02em] text-ink">
                  Question by question
                </h2>
                <p className="mt-1 text-[0.86rem] text-ink-mute">
                  Right answers unlock a skip; wrong answers just mean that lesson is in your plan.
                </p>
              </div>
              <button type="button" onClick={retake} className="btn btn-secondary btn-sm">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Retake check
              </button>
            </div>

            <ol className="mt-4 space-y-4">
              {questions.map((q, qi) => {
                const r = resultById.get(q.id);
                if (!r) return null;
                return (
                  <li key={q.id} className="card p-5 md:p-6">
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white",
                          r.isCorrect ? "bg-success" : "bg-danger",
                        )}
                      >
                        {r.isCorrect ? <Check className="h-3.5 w-3.5" aria-hidden /> : <X className="h-3.5 w-3.5" aria-hidden />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.72rem] font-bold uppercase tracking-[0.1em] text-ink-mute">
                          Question {qi + 1} · {r.isCorrect ? "Correct — lesson skipped" : "Not quite — lesson stays in your plan"}
                        </p>
                        <p className="mt-1 text-[0.98rem] font-semibold leading-snug text-ink">{q.prompt}</p>
                        {lessonTitles[r.lessonId] && (
                          <p className="mt-1 text-[0.8rem] text-ink-mute">
                            Covers: <span className="font-medium text-ink-soft">{lessonTitles[r.lessonId]}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <ul className="mt-3.5 grid gap-2">
                      {q.options.map((option, oi) => {
                        const correct = oi === r.correctIndex;
                        const wrongPick = oi === r.selectedIndex && !r.isCorrect;
                        return (
                          <li
                            key={option}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[0.9rem]",
                              correct && "border-success/45 bg-success-bg font-medium text-success",
                              wrongPick && "border-danger/40 bg-danger-bg font-medium text-danger",
                              !correct && !wrongPick && "border-line bg-paper text-ink-mute",
                            )}
                          >
                            <span className="flex min-w-0 items-start gap-2.5">
                              <span className="mt-px text-[0.74rem] font-bold opacity-70">
                                {OPTION_LETTERS[oi] ?? oi + 1}
                              </span>
                              <span className="min-w-0 break-words">{option}</span>
                            </span>
                            {correct && <Check className="h-4 w-4 shrink-0" aria-hidden />}
                            {wrongPick && <span className="shrink-0 text-[0.72rem] font-semibold">Your answer</span>}
                          </li>
                        );
                      })}
                    </ul>

                    {r.explanation && (
                      <div className="mt-3.5 rounded-xl bg-paper-2 px-3.5 py-3 text-[0.88rem] leading-relaxed text-ink-soft">
                        <strong className="font-semibold text-ink">Why: </strong>
                        {r.explanation}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={retake} className="btn btn-secondary btn-sm">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Retake check
              </button>
              <Link href="/dashboard" className="text-[0.86rem] font-semibold text-brand link-underline">
                Back to Today
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  /* ───────────────────────────── Question view ───────────────────────────── */

  return (
    <div className="min-h-dvh bg-paper">
      {topBar}
      <main id="main" className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        <div className="animate-fade-up">
          <p className="eyebrow">
            <Target className="h-3.5 w-3.5 text-brand" aria-hidden />
            Placement check
          </p>
          <h1 className="mt-2.5 text-balance font-display text-[2rem] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[2.4rem]">
            Skip what you{" "}
            <span className="font-serif text-[1.07em] font-normal italic text-brand">already know.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-[0.98rem] leading-relaxed text-ink-soft">
            {total} quick {pluralize(total, "question")} about the course material. Each correct answer lets you skip
            the lesson it covers, so your daily plan starts where it’s actually useful. No timer, no penalty for
            guessing wrong — and you can retake this any time.
          </p>

          <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] font-medium text-ink-soft">
            <li className="inline-flex items-center gap-1.5">
              <ListChecks className="h-4 w-4 text-brand" aria-hidden />
              {total} {pluralize(total, "question")}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-brand" aria-hidden />
              Takes about 2 minutes
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Info className="h-4 w-4 text-brand" aria-hidden />
              Skipped lessons can still be watched
            </li>
          </ul>
        </div>

        {/* Progress */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-3 text-[0.82rem] font-semibold text-ink-soft">
            <span>
              Question {index + 1} of {total}
            </span>
            <span className="text-ink-mute">
              {answeredCount} of {total} answered
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2 ring-1 ring-line">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-500"
              style={{ width: `${Math.max(((index + 1) / total) * 100, 4)}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5" aria-label="Jump to question">
            {questions.map((q, qi) => {
              const answered = typeof answers[q.id] === "number";
              const current = qi === index;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setIndex(qi)}
                  aria-label={`Question ${qi + 1}${answered ? " (answered)" : ""}`}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border text-[0.78rem] font-bold transition-all",
                    current && "border-brand bg-brand text-on-brand",
                    !current && answered && "border-brand/30 bg-lime text-on-lime",
                    !current && !answered && "border-line bg-card text-ink-mute hover:border-line-strong hover:text-ink",
                  )}
                >
                  {answered && !current ? <Check className="h-3.5 w-3.5" aria-hidden /> : qi + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Question card */}
        <div className="card mt-5 p-5 shadow-soft sm:p-7">
          <p className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Choose the best answer</p>
          <h2 className="mt-2 text-pretty text-[1.12rem] font-semibold leading-snug text-ink sm:text-[1.2rem]">
            {question.prompt}
          </h2>

          <div role="radiogroup" aria-label={`Question ${index + 1}`} className="mt-5 grid gap-2.5">
            {question.options.map((option, oi) => {
              const active = currentAnswer === oi;
              return (
                <label
                  key={option}
                  className={cn(
                    "flex cursor-pointer items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-[0.96rem] transition-all",
                    active
                      ? "border-brand bg-lime/70 font-medium text-ink shadow-soft ring-1 ring-brand/25"
                      : "border-line bg-paper text-ink-soft hover:border-line-strong hover:bg-card hover:text-ink",
                  )}
                >
                  <input
                    type="radio"
                    name={`placement-${question.id}`}
                    value={oi}
                    checked={active}
                    onChange={() => selectAnswer(oi)}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[0.8rem] font-bold",
                      active ? "bg-brand text-on-brand" : "bg-card text-ink-mute ring-1 ring-line",
                    )}
                    aria-hidden
                  >
                    {OPTION_LETTERS[oi] ?? oi + 1}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{option}</span>
                  {active && <CircleCheck className="h-5 w-5 shrink-0 text-brand" aria-hidden />}
                </label>
              );
            })}
          </div>

          {error && (
            <div role="alert" className="alert-error mt-4 flex items-start gap-2">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <button type="button" onClick={goBack} disabled={index === 0} className="btn btn-secondary btn-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Previous
            </button>

            {isLast ? (
              <div className="flex flex-wrap items-center gap-3">
                {!allAnswered && (
                  <p className="text-[0.82rem] text-ink-mute" aria-live="polite">
                    {total - answeredCount} {pluralize(total - answeredCount, "question")} still unanswered.
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!allAnswered || busy}
                  className="btn btn-primary"
                >
                  {busy ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Sparkles className="h-4 w-4" aria-hidden />
                  )}
                  {busy ? "Checking your answers…" : "Check my answers"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={goNext}
                disabled={currentAnswer === undefined}
                className="btn btn-primary"
                title={currentAnswer === undefined ? "Pick an answer to continue" : undefined}
              >
                Next question
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        </div>

        <p className="mt-5 text-center text-[0.84rem] text-ink-mute">
          Not sure about some of these? Pick your best guess — a wrong answer only means that lesson stays in your plan.{" "}
          <Link href={`/learn/${course.slug}`} className="font-semibold text-brand link-underline">
            Skip the check for now
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
