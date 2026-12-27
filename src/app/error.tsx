"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CircleAlert, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error", error);
  }, [error]);

  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-paper px-5 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-peach text-on-peach">
        <CircleAlert className="h-7 w-7" aria-hidden />
      </span>
      <p className="eyebrow mt-6 justify-center">Something went sideways</p>
      <h1 className="mt-2 max-w-xl text-balance font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
        That didn’t go to plan.{" "}
        <span className="font-serif text-[1.07em] font-normal italic text-brand">Let’s try that again.</span>
      </h1>
      <p className="mt-4 max-w-md text-pretty text-[0.98rem] leading-relaxed text-ink-soft">
        An unexpected error interrupted this page. Nothing you’ve saved is lost — your courses, notes and progress are
        still there. Try again, or head back home if it keeps happening.
      </p>
      {error.digest && (
        <p className="mt-3 rounded-full bg-paper-2 px-3 py-1 font-mono text-[0.76rem] text-ink-mute">
          Reference: {error.digest}
        </p>
      )}
      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="btn btn-primary btn-lg">
          <RotateCcw className="h-4 w-4" aria-hidden />
          Try again
        </button>
        <Link href="/" className="btn btn-secondary btn-lg">
          <Home className="h-4 w-4 text-brand" aria-hidden />
          Back to home
        </Link>
      </div>
    </main>
  );
}
