"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  Link2,
  LoaderCircle,
  Sparkles,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const STAGES = [
  { label: "Reading the video", detail: "Title, channel, length and any public captions." },
  { label: "Finding the structure", detail: "Using the creator’s chapters or spotting natural topic shifts." },
  { label: "Planning lessons", detail: "Splitting the timeline into focused, finishable sittings." },
  { label: "Writing notes & quizzes", detail: "Summaries, key points, key terms and recall checks." },
  { label: "Checking every timestamp", detail: "Making sure every answer replays the right moment." },
] as const;

type BuildResult = {
  course: { slug: string; title: string; existing: boolean; mode: "ai" | "guide" };
};

export function CourseBuilder() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<BuildResult["course"] | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!loading) return;
    const stageTimer = setInterval(() => {
      setStage((current) => Math.min(current + 1, STAGES.length - 1));
    }, 3800);
    const clockTimer = setInterval(() => setElapsed((current) => current + 1), 1000);
    return () => {
      clearInterval(stageTimer);
      clearInterval(clockTimer);
    };
  }, [loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    const trimmed = url.trim();
    if (!trimmed) {
      setError("Paste a YouTube link first.");
      return;
    }
    if (trimmed.length > 500) {
      setError("That link is too long. Paste just the video URL.");
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStage(0);
    setElapsed(0);
    setLoading(true);
    setResult(null);

    const response = await apiRequest<BuildResult>("/api/courses", {
      method: "POST",
      body: { youtubeUrl: trimmed },
      signal: controller.signal,
    });

    if (controller.signal.aborted) {
      setLoading(false);
      return;
    }

    if (!response.ok) {
      setLoading(false);
      if (response.status === 401) {
        router.replace("/login?next=/new");
        router.refresh();
        return;
      }
      if (response.code === "rate_limited" && response.retryAfterSeconds) {
        const mins = Math.max(1, Math.ceil(response.retryAfterSeconds / 60));
        setError(`${response.error} (about ${mins} ${mins === 1 ? "minute" : "minutes"})`);
      } else {
        setError(response.error);
      }
      return;
    }

    const course = response.data.course;
    setStage(STAGES.length - 1);
    setResult(course);
    setLoading(false);
    redirectTimer.current = setTimeout(() => {
      router.push(`/learn/${course.slug}`);
      router.refresh();
    }, 1400);
  }

  function cancelBuild() {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setError("Import cancelled. Your link is still here whenever you’re ready.");
  }

  function resetResult() {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
    setResult(null);
  }

  return (
    <div className="card relative overflow-hidden shadow-soft">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-lime/70 blur-3xl" />

      <div className="relative p-6 md:p-8">
        {result ? (
          <div className="animate-fade-up py-4 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-bg text-success">
              <CircleCheck className="h-7 w-7" aria-hidden />
            </span>
            <p className="mt-5 eyebrow justify-center">Course ready</p>
            <h2 className="mx-auto mt-2 max-w-lg text-balance font-display text-[1.75rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
              {result.title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[0.92rem] leading-relaxed text-ink-soft">
              {result.existing
                ? "This video already had a course available to your account, so we’re opening that one instead of making a duplicate."
                : result.mode === "ai"
                  ? "Lessons, study notes and quizzes were written from the transcript and checked against the source timestamps."
                  : "Guide mode: lessons follow the creator’s chapters or even time slices. AI-written quizzes aren’t enabled on this server — bring your own notes as you watch."}
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href={`/learn/${result.slug}`} className="btn btn-primary">
                <Sparkles className="h-4 w-4" aria-hidden />
                Open my course now
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <button type="button" onClick={resetResult} className="btn btn-ghost">
                Build another
              </button>
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 text-[0.8rem] text-ink-mute">
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />
              Taking you to your course…
            </p>
          </div>
        ) : loading ? (
          <div aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="eyebrow">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden />
                  Building your course
                </p>
                <h2 className="mt-2 font-display text-[1.6rem] font-semibold leading-tight tracking-[-0.025em] text-ink">
                  Shaping the video into{" "}
                  <span className="font-serif text-[1.07em] font-normal italic text-brand">lessons.</span>
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[0.78rem] font-semibold tabular-nums text-ink-soft">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                {elapsed}s
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-2">
              <Link2 className="h-4 w-4 shrink-0 text-brand" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-mono text-[0.8rem] text-ink-soft">{url.trim()}</span>
            </div>

            <ol className="mt-6 space-y-2.5">
              {STAGES.map((item, index) => {
                const done = index < stage;
                const active = index === stage;
                return (
                  <li
                    key={item.label}
                    className={cn(
                      "flex items-start gap-3.5 rounded-2xl border px-4 py-3 transition-all duration-300",
                      active && "border-brand/40 bg-lime/60 shadow-soft",
                      done && "border-line bg-paper",
                      !active && !done && "border-line/70 bg-transparent opacity-55",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.76rem] font-bold",
                        done && "bg-success-bg text-success",
                        active && "bg-brand text-on-brand",
                        !active && !done && "bg-paper-2 text-ink-mute",
                      )}
                    >
                      {done ? (
                        <Check className="h-4 w-4" aria-hidden />
                      ) : active ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className={cn("text-[0.94rem] font-semibold", active || done ? "text-ink" : "text-ink-mute")}>
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[0.82rem] leading-snug text-ink-soft">{item.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.82rem] leading-relaxed text-ink-mute">
                This usually takes 20–90 seconds depending on the video’s length. Keep this tab open.
              </p>
              <button type="button" onClick={cancelBuild} className="btn btn-ghost btn-sm">
                <X className="h-3.5 w-3.5" aria-hidden />
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lime text-on-lime">
                <Link2 className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-display text-[1.35rem] font-semibold tracking-[-0.02em] text-ink">
                  Paste a public YouTube link
                </h2>
                <p className="text-[0.86rem] text-ink-mute">A talk, a lecture, a tutorial — anything public.</p>
              </div>
            </div>

            <label htmlFor="youtube-url" className="field-label mt-6">
              YouTube video URL
            </label>
            <div
              className={cn(
                "flex flex-col gap-2 rounded-[20px] border bg-paper p-2 transition-colors focus-within:border-brand focus-within:bg-card focus-within:ring-3 focus-within:ring-brand/20 sm:flex-row sm:items-center sm:rounded-full sm:pl-4 sm:pr-1.5",
                error ? "border-danger/50" : "border-line-strong",
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5 px-2 sm:px-0">
                <Link2 className="hidden h-4 w-4 shrink-0 text-ink-mute sm:block" aria-hidden />
                <input
                  id="youtube-url"
                  name="youtubeUrl"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={500}
                  value={url}
                  onChange={(event) => {
                    setUrl(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://www.youtube.com/watch?v=…"
                  aria-invalid={error ? "true" : undefined}
                  aria-describedby="youtube-url-help"
                  disabled={loading}
                  className="w-full min-w-0 bg-transparent py-2.5 text-[0.95rem] text-ink outline-none placeholder:text-ink-mute"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg shrink-0">
                <Sparkles className="h-4 w-4" aria-hidden />
                Build my course
              </button>
            </div>

            {error && (
              <div role="alert" className="alert-error mt-3 flex items-start gap-2">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{error}</span>
              </div>
            )}

            <p id="youtube-url-help" className="mt-3.5 text-[0.82rem] leading-relaxed text-ink-mute">
              Works with <span className="font-mono text-[0.78rem] text-ink-soft">youtube.com/watch?v=…</span>,{" "}
              <span className="font-mono text-[0.78rem] text-ink-soft">youtu.be/…</span>,{" "}
              <span className="font-mono text-[0.78rem] text-ink-soft">youtube.com/shorts/…</span> and{" "}
              <span className="font-mono text-[0.78rem] text-ink-soft">/live/…</span> links. The video must be public
              and at least a couple of minutes long.
            </p>

            <div className="mt-7 grid gap-3 border-t border-line pt-5 sm:grid-cols-3">
              {[
                { icon: Sparkles, title: "AI-authored", copy: "Notes and quizzes written from the transcript when enabled." },
                { icon: Check, title: "Private to you", copy: "Imported courses are only visible to your account." },
                { icon: Clock, title: "Fair-use limits", copy: "15 imports per hour, 25 per day per account." },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-2.5">
                  <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
                  <div>
                    <p className="text-[0.84rem] font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[0.78rem] leading-snug text-ink-mute">{item.copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
