"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { CalendarDays, LayoutDashboard, Sparkles, Star, Trophy, X } from "lucide-react";
import { formatDate } from "@/lib/utils";

export type EarnedAchievement = {
  id: string;
  courseId?: string;
  courseSlug: string;
  courseTitle: string;
  stars: number;
  note: string;
  completedAt: string;
};

type ConfettiPiece = {
  left: string;
  delay: number;
  duration: number;
  drift: number;
  rotate: number;
  width: number;
  height: number;
  color: string;
  round?: boolean;
};

const CONFETTI_COLORS = ["#dde8b4", "#f3c969", "#c4b8d4", "#ffffff", "#f8c9a8", "#b8c85e"];

/** Deterministic confetti burst — no randomness, so server and client markup agree. */
const CONFETTI: ConfettiPiece[] = Array.from({ length: 22 }, (_, index) => {
  const round = index % 5 === 0;
  return {
    left: `${3 + ((index * 37) % 94)}%`,
    delay: (index % 7) * 110,
    duration: 2300 + (index % 5) * 320,
    drift: ((index % 2 === 0 ? 1 : -1) * (14 + ((index * 13) % 46))),
    rotate: (index % 2 === 0 ? 1 : -1) * (160 + (index % 6) * 90),
    width: round ? 7 : 6 + (index % 3) * 2,
    height: round ? 7 : 13 + (index % 3) * 3,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    round,
  };
});

/**
 * Full-screen celebration shown the moment a learner completes their final lesson.
 * Trophy, animated stars, confetti, a happy note and the completion date — with a focus
 * trap, Escape to close, scroll lock and reduced-motion support.
 */
export function AchievementCelebration({
  achievement,
  onClose,
}: {
  achievement: EarnedAchievement;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLAnchorElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => primaryRef.current?.focus(), 40);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  const stars = Math.min(Math.max(achievement.stars, 1), 5);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto p-4 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close achievement"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default animate-fade-in bg-[#0b110d]/75 backdrop-blur-md"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="achievement-title"
        aria-describedby="achievement-note"
        className="relative my-auto w-full max-w-[540px] animate-slide-up overflow-hidden rounded-[32px] border border-white/10 bg-[#182412] text-[#f3f5e7] shadow-lift"
      >
        {/* Warm glow washes */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-[#b8c85e]/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -right-20 h-72 w-72 rounded-full bg-[#c4b8d4]/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#f3c969]/10 to-transparent"
        />

        {/* Confetti */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {CONFETTI.map((piece, index) => (
            <span
              key={index}
              className="achievement-confetti absolute top-[-14%] block"
              style={
                {
                  left: piece.left,
                  width: piece.width,
                  height: piece.height,
                  backgroundColor: piece.color,
                  borderRadius: piece.round ? "999px" : "2px",
                  animationDelay: `${piece.delay}ms`,
                  animationDuration: `${piece.duration}ms`,
                  "--confetti-drift": `${piece.drift}px`,
                  "--confetti-rotate": `${piece.rotate}deg`,
                } as CSSProperties
              }
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close achievement and keep reviewing"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[#f3f5e7]/80 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="h-[18px] w-[18px]" aria-hidden />
        </button>

        <div className="relative px-6 pb-8 pt-9 text-center sm:px-10 sm:pb-9 sm:pt-10">
          <p className="eyebrow justify-center text-[#b8c85e]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Achievement unlocked
          </p>

          {/* Trophy medallion */}
          <div className="relative mx-auto mt-5 flex h-28 w-28 items-center justify-center">
            <span
              aria-hidden
              className="achievement-halo absolute inset-0 rounded-full bg-[#dde8b4]/30 blur-xl"
            />
            <span
              aria-hidden
              className="absolute inset-1.5 rounded-full border border-[#f3c969]/35"
            />
            <span className="relative flex h-[88px] w-[88px] items-center justify-center rounded-full bg-gradient-to-br from-[#f6fadf] via-[#dde8b4] to-[#b8c85e] text-[#26330f] shadow-[0_20px_44px_-14px_rgba(221,232,180,0.65),inset_0_2px_0_rgba(255,255,255,0.65),inset_0_-3px_0_rgba(74,94,31,0.2)] ring-4 ring-white/10">
              <Trophy className="h-11 w-11" strokeWidth={1.8} aria-hidden />
            </span>
          </div>

          {/* Stars */}
          <div
            className="mt-5 flex items-center justify-center gap-2"
            role="img"
            aria-label={`${stars} of ${stars} stars earned`}
          >
            {Array.from({ length: stars }, (_, index) => (
              <span
                key={index}
                className="achievement-star inline-flex"
                style={{ animationDelay: `${260 + index * 160}ms` }}
              >
                <Star
                  className="h-8 w-8 fill-[#f3c969] text-[#f3c969] drop-shadow-[0_3px_8px_rgba(243,201,105,0.5)] sm:h-9 sm:w-9"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </span>
            ))}
          </div>

          <h2
            id="achievement-title"
            className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.06] tracking-[-0.03em] text-white sm:text-[2.15rem]"
          >
            You finished{" "}
            <span className="font-serif text-[1.1em] font-normal italic text-[#dde8b4]">
              {achievement.courseTitle}
            </span>
            !
          </h2>

          <p
            id="achievement-note"
            className="mx-auto mt-4 max-w-md text-pretty text-[0.98rem] leading-relaxed text-[#f3f5e7]/85"
          >
            {achievement.note}
          </p>

          <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[0.78rem] font-medium text-[#f3f5e7]/75">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            Trophy earned {formatDate(achievement.completedAt)} · saved to your shelf
          </p>

          <div className="mt-7 flex flex-col-reverse items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onClose}
              className="btn border-white/20 bg-white/5 text-[#f3f5e7] hover:bg-white/10"
            >
              Keep reviewing
            </button>
            <Link ref={primaryRef} href="/dashboard" className="btn btn-lime">
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              Back to Today
            </Link>
          </div>

          <p className="mt-4 text-[0.78rem] text-[#f3f5e7]/55">
            Your trophy, stars and this note live on your trophy shelf.
          </p>
        </div>
      </div>
    </div>
  );
}
