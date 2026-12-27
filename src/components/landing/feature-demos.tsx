"use client";

import { useMemo, useState } from "react";
import { BookOpen, Check, ChevronRight, CircleAlert, ListChecks, Play, RotateCcw, Sparkles } from "lucide-react";
import { buildStudyPlan, type PlanLesson } from "@/lib/planner";
import { cn, formatDuration } from "@/lib/utils";

/* ───────────────────────── Shared demo data ───────────────────────── */

type DemoLesson = PlanLesson & { moduleTitle: string };

const DEMO_LESSONS: DemoLesson[] = [
  { id: "d1", title: "Variables & input", durationSeconds: 12 * 60, position: 0, moduleTitle: "Getting started" },
  { id: "d2", title: "Lists & loops", durationSeconds: 18 * 60, position: 1, moduleTitle: "Getting started" },
  { id: "d3", title: "Functions & returns", durationSeconds: 22 * 60, position: 2, moduleTitle: "Writing logic" },
  { id: "d4", title: "Dictionaries", durationSeconds: 16 * 60, position: 3, moduleTitle: "Writing logic" },
  { id: "d5", title: "Classes & objects", durationSeconds: 24 * 60, position: 4, moduleTitle: "Real programs" },
];

const PLACEMENT_DEMO = [
  {
    id: "p1",
    lessonId: "d1",
    prompt: "What does input() return in Python?",
    options: ["A string", "A number", "A list"],
    correctIndex: 0,
  },
  {
    id: "p2",
    lessonId: "d2",
    prompt: "Which method adds an item to the end of a list?",
    options: ["push()", "append()", "add()"],
    correctIndex: 1,
  },
  {
    id: "p3",
    lessonId: "d3",
    prompt: "Which keyword sends a value back from a function?",
    options: ["print", "return", "send"],
    correctIndex: 1,
  },
];

/* ───────────────────────── Placement demo ───────────────────────── */

export function PlacementDemo() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);

  const allAnswered = PLACEMENT_DEMO.every((q) => typeof answers[q.id] === "number");

  const result = useMemo(() => {
    const knownLessonIds = PLACEMENT_DEMO.filter((q) => answers[q.id] === q.correctIndex).map((q) => q.lessonId);
    const before = buildStudyPlan(DEMO_LESSONS, 30);
    const after = buildStudyPlan(DEMO_LESSONS, 30, { skippedIds: knownLessonIds });
    return { knownLessonIds, knownCount: knownLessonIds.length, before, after };
  }, [answers]);

  function reset() {
    setAnswers({});
    setChecked(false);
  }

  return (
    <div>
      <div className="space-y-3">
        {PLACEMENT_DEMO.map((q, qi) => {
          const selected = answers[q.id];
          return (
            <div key={q.id} className="rounded-2xl border border-line bg-paper p-3.5">
              <p className="text-[0.86rem] font-semibold leading-snug text-ink">
                <span className="mr-1.5 text-ink-mute">{qi + 1}.</span>
                {q.prompt}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label={q.prompt}>
                {q.options.map((option, oi) => {
                  const active = selected === oi;
                  const showCorrect = checked && oi === q.correctIndex;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={checked}
                      aria-pressed={active}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.8rem] font-medium transition-all",
                        !checked && active && "border-brand bg-lime text-on-lime",
                        !checked && !active && "border-line bg-card text-ink-soft hover:border-line-strong hover:text-ink",
                        checked && showCorrect && "border-success/50 bg-success-bg text-success",
                        checked && active && !showCorrect && "border-danger/40 bg-danger-bg text-danger",
                        checked && !showCorrect && !active && "border-line bg-card text-ink-mute opacity-60",
                      )}
                    >
                      {checked && showCorrect && <Check className="h-3.5 w-3.5" aria-hidden />}
                      {checked && active && !showCorrect && <CircleAlert className="h-3.5 w-3.5" aria-hidden />}
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {!checked ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!allAnswered}
            onClick={() => setChecked(true)}
            className="btn btn-primary btn-sm"
          >
            Check my placement
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <p className="text-[0.8rem] text-ink-mute" aria-live="polite">
            {allAnswered ? "Ready when you are." : "Answer all three to see your plan."}
          </p>
        </div>
      ) : (
        <div className="mt-4 animate-fade-up rounded-2xl bg-paper-2 p-4">
          <p className="flex items-start gap-2 text-[0.88rem] font-medium leading-snug text-ink">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
            <span>
              {result.knownCount === 3
                ? "You already know all three topics — your demo plan drops to 2 days."
                : result.knownCount === 0
                  ? "Fresh start: all 5 lessons stay in your plan, spread across 4 days."
                  : `You already know ${result.knownCount} of 3 — ${result.knownCount === 1 ? "1 lesson is" : `${result.knownCount} lessons are`} skipped and your plan shrinks from ${result.before.days.length} days to ${result.after.days.length}.`}
            </span>
          </p>

          <ul className="mt-3 space-y-1.5">
            {DEMO_LESSONS.map((lesson) => {
              const skipped = result.knownLessonIds.includes(lesson.id);
              return (
                <li
                  key={lesson.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-[0.82rem]",
                    skipped ? "border-dashed border-line-strong bg-transparent text-ink-mute" : "border-line bg-card text-ink",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold",
                        skipped ? "bg-success-bg text-success" : "bg-paper-2 text-ink-soft",
                      )}
                    >
                      {skipped ? <Check className="h-3 w-3" aria-hidden /> : lesson.position + 1}
                    </span>
                    <span className={cn("truncate font-medium", skipped && "line-through decoration-ink-mute/50")}>
                      {lesson.title}
                    </span>
                  </span>
                  <span className="shrink-0 text-[0.76rem] text-ink-mute">
                    {skipped ? "Already known" : formatDuration(lesson.durationSeconds)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.8rem] text-ink-mute">
              New plan: <strong className="font-semibold text-ink">{result.after.days.length} days</strong> at 30 min/day
              {" · "}
              <strong className="font-semibold text-ink">{formatDuration(result.after.remainingSeconds)}</strong> left
            </p>
            <button type="button" onClick={reset} className="btn btn-ghost btn-sm">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Try again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Watch / read demo ───────────────────────── */

const NOTE_POINTS = [
  "Lists are ordered and mutable; indexes start at 0 and negative indexes count from the end.",
  "append(), insert(), pop() and len() cover most day-to-day list work.",
  "def creates a function and return hands a value back to whoever called it.",
  "if / elif / else picks exactly one branch, based on the first true condition.",
];

export function WatchReadDemo() {
  const [tab, setTab] = useState<"watch" | "notes">("watch");

  return (
    <div>
      <div role="tablist" aria-label="Lesson view" className="inline-flex rounded-full border border-line bg-paper-2 p-1">
        <button
          type="button"
          role="tab"
          id="demo-tab-watch"
          aria-selected={tab === "watch"}
          aria-controls="demo-panel-watch"
          onClick={() => setTab("watch")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold transition-all",
            tab === "watch" ? "bg-card text-ink shadow-soft" : "text-ink-mute hover:text-ink",
          )}
        >
          <Play className="h-3.5 w-3.5" aria-hidden />
          Watch
        </button>
        <button
          type="button"
          role="tab"
          id="demo-tab-notes"
          aria-selected={tab === "notes"}
          aria-controls="demo-panel-notes"
          onClick={() => setTab("notes")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold transition-all",
            tab === "notes" ? "bg-card text-ink shadow-soft" : "text-ink-mute hover:text-ink",
          )}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden />
          Study notes
        </button>
      </div>

      {tab === "watch" ? (
        <div
          id="demo-panel-watch"
          role="tabpanel"
          aria-labelledby="demo-tab-watch"
          className="mt-4 animate-fade-in overflow-hidden rounded-2xl border border-line bg-[#101a14]"
        >
          <div className="relative flex aspect-video items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#31434a,#101a14_70%)]">
            <div className="absolute left-4 top-4 rounded-full bg-black/40 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-white/80">
              Lesson 2 · 1:12:45
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-[#1B240C] shadow-lg">
              <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden />
            </div>
            <div className="absolute inset-x-4 bottom-4">
              <div className="relative h-1.5 rounded-full bg-white/25">
                <div className="absolute inset-y-0 left-0 w-[38%] rounded-full bg-[#DDE8B4]" />
                <span className="absolute left-[38%] top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#101a14] bg-[#DDE8B4]" />
                {[12, 26, 55, 72, 88].map((mark) => (
                  <span
                    key={mark}
                    className="absolute top-1/2 h-2 w-0.5 -translate-y-1/2 rounded-full bg-white/45"
                    style={{ left: `${mark}%` }}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[0.7rem] font-medium text-white/65">
                <span>Lists, functions &amp; conditionals</span>
                <span>3 lessons left today</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-[0.78rem] text-white/70">
            <span className="truncate">The original video stays on YouTube — you just watch the right part.</span>
            <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 font-semibold text-[#DDE8B4]">Chapter markers</span>
          </div>
        </div>
      ) : (
        <div
          id="demo-panel-notes"
          role="tabpanel"
          aria-labelledby="demo-tab-notes"
          className="mt-4 animate-fade-in rounded-2xl border border-line bg-paper p-4 md:p-5"
        >
          <p className="eyebrow text-[0.68rem]">Study notes · Lesson 2</p>
          <h4 className="mt-1.5 font-display text-[1.08rem] font-semibold tracking-[-0.01em] text-ink">
            Lists, functions &amp; conditionals
          </h4>
          <p className="mt-2 text-[0.86rem] leading-relaxed text-ink-soft">
            Store collections of values in lists, wrap reusable logic in functions that return results, and branch
            with if statements while building a better calculator.
          </p>
          <ul className="mt-3 space-y-2">
            {NOTE_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2 text-[0.84rem] leading-snug text-ink-soft">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {["List", "Tuple", "return", "if / elif"].map((term) => (
              <span key={term} className="chip">
                {term}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Daily pace demo ───────────────────────── */

const PACE_OPTIONS = [30, 60, 90] as const;

export function PaceDemo() {
  const [pace, setPace] = useState<(typeof PACE_OPTIONS)[number]>(30);
  const plan = useMemo(() => buildStudyPlan(DEMO_LESSONS, pace), [pace]);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.8rem] font-medium text-ink-mute">Daily study time</span>
        <div className="inline-flex rounded-full border border-line bg-paper-2 p-1" role="group" aria-label="Daily study time">
          {PACE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={pace === option}
              onClick={() => setPace(option)}
              className={cn(
                "rounded-full px-3 py-1 text-[0.78rem] font-semibold transition-all",
                pace === option ? "bg-brand text-on-brand shadow-sm" : "text-ink-mute hover:text-ink",
              )}
            >
              {option}m
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {plan.days.map((day) => (
          <div key={day.day} className="animate-fade-in rounded-2xl border border-line bg-paper p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.82rem] font-semibold text-ink">Day {day.day}</span>
              <span className="text-[0.76rem] font-medium text-ink-mute">{formatDuration(day.totalSeconds)}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {day.lessons.map((lesson) => (
                <span
                  key={lesson.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2 py-1 text-[0.76rem] font-medium text-ink-soft shadow-sm ring-1 ring-line"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
                  {lesson.title}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[0.8rem] text-ink-mute" aria-live="polite">
        {DEMO_LESSONS.length} lessons · {formatDuration(plan.remainingSeconds)} of video, spread across{" "}
        {plan.days.length} {plan.days.length === 1 ? "day" : "days"}. Change your pace any time.
      </p>
    </div>
  );
}

/* ───────────────────────── Quiz + notes decorative mocks ───────────────────────── */

export function QuizMock() {
  return (
    <div className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">
          <ListChecks className="h-3.5 w-3.5" aria-hidden />
          Recall check · Question 2 of 2
        </span>
        <span className="rounded-full bg-success-bg px-2 py-0.5 text-[0.72rem] font-semibold text-success">2 / 2</span>
      </div>
      <p className="mt-3 text-[0.9rem] font-semibold leading-snug text-ink">
        What does a function return if it has no return statement?
      </p>
      <div className="mt-3 grid gap-2">
        {["0", "None", "An empty string"].map((option, index) => {
          const correct = index === 1;
          return (
            <div
              key={option}
              className={cn(
                "flex items-center justify-between rounded-xl border px-3 py-2 text-[0.84rem] font-medium",
                correct ? "border-success/50 bg-success-bg text-success" : "border-line bg-card text-ink-mute",
              )}
            >
              <span>{option}</span>
              {correct && <Check className="h-4 w-4" aria-hidden />}
            </div>
          );
        })}
      </div>
      <div className="mt-3 rounded-xl bg-peach px-3 py-2.5 text-[0.82rem] leading-snug text-on-peach">
        Python functions implicitly return <strong>None</strong>. That is why a function without an explicit return
        still gives you back something.
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-[0.78rem] font-semibold text-on-brand">
          <Play className="h-3 w-3 fill-current" aria-hidden />
          Replay the moment · 1:34:11
        </span>
        <span className="text-[0.76rem] text-ink-mute">Wrong answer? Jump straight back to the explanation.</span>
      </div>
    </div>
  );
}

export function NoteMock() {
  return (
    <div className="space-y-2.5">
      <div className="rounded-2xl border border-line bg-paper p-3.5">
        <div className="flex items-center justify-between gap-2 text-[0.72rem] font-semibold text-ink-mute">
          <span className="inline-flex items-center gap-1.5">
            <Play className="h-3 w-3" aria-hidden />
            Lesson 1 · 6:45
          </span>
          <span>My note</span>
        </div>
        <p className="mt-1.5 text-[0.86rem] leading-snug text-ink">
          print() shows output. input() reads a string — convert it with int() before doing maths.
        </p>
      </div>
      <div className="rounded-2xl border border-dashed border-line-strong bg-paper p-3.5">
        <div className="flex items-center justify-between gap-2 text-[0.72rem] font-semibold text-ink-mute">
          <span className="inline-flex items-center gap-1.5">
            <Play className="h-3 w-3" aria-hidden />
            Lesson 4 · 3:21:26
          </span>
          <span>My note</span>
        </div>
        <p className="mt-1.5 text-[0.86rem] leading-snug text-ink">
          &ldquo;a&rdquo; appends to a file, &ldquo;w&rdquo; overwrites it. Always close the file after writing.
        </p>
      </div>
    </div>
  );
}
