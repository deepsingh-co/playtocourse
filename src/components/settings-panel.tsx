"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  CircleCheck,
  Clock,
  LoaderCircle,
  LogOut,
  Save,
  UserRound,
} from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const PACE_OPTIONS = [
  { minutes: 30, title: "A lesson a day", copy: "Light and steady. Fits around a busy schedule." },
  { minutes: 60, title: "Steady and comfortable", copy: "The sweet spot for most courses. One sitting a day." },
  { minutes: 90, title: "Serious momentum", copy: "Finish faster without turning study into a chore." },
  { minutes: 120, title: "Deep work sessions", copy: "Longer blocks for big courses and weekend binges." },
] as const;

type DailyMinutes = (typeof PACE_OPTIONS)[number]["minutes"];

export function SettingsForm({
  initialName,
  initialDailyMinutes,
  email,
}: {
  initialName: string;
  initialDailyMinutes: number;
  email: string;
}) {
  const router = useRouter();
  const initialPace: DailyMinutes = PACE_OPTIONS.some((p) => p.minutes === initialDailyMinutes)
    ? (initialDailyMinutes as DailyMinutes)
    : 60;

  const [name, setName] = useState(initialName);
  const [pace, setPace] = useState<DailyMinutes>(initialPace);
  const [savedName, setSavedName] = useState(initialName);
  const [savedPace, setSavedPace] = useState<DailyMinutes>(initialPace);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = name.trim() !== savedName || pace !== savedPace;
  const nameValid = name.trim().length >= 2 && name.trim().length <= 60;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !dirty) return;
    setError(null);
    setSaved(false);

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }

    setSaving(true);
    const result = await apiRequest<{ ok: boolean; user: { name: string; dailyMinutes: number } }>("/api/settings", {
      method: "PATCH",
      body: { name: trimmed, dailyMinutes: pace },
    });

    if (!result.ok) {
      setSaving(false);
      if (result.status === 401) {
        router.replace("/login?next=/settings");
        router.refresh();
        return;
      }
      setError(result.error);
      return;
    }

    setName(result.data.user.name);
    setSavedName(result.data.user.name);
    setSavedPace(result.data.user.dailyMinutes as DailyMinutes);
    setSaving(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
      {/* Profile */}
      <section className="card p-6 shadow-soft md:p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-lime text-on-lime">
            <UserRound className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">Profile</h2>
            <p className="text-[0.84rem] text-ink-mute">How we greet you on Today and in your sidebar.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-name" className="field-label">
              Name
            </label>
            <input
              id="settings-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (error) setError(null);
                if (saved) setSaved(false);
              }}
              aria-invalid={!nameValid && name.length > 0 ? "true" : undefined}
              className="text-input"
            />
            {!nameValid && name.length > 0 && (
              <p className="mt-1.5 text-[0.78rem] text-danger">Name must be between 2 and 60 characters.</p>
            )}
          </div>
          <div>
            <label htmlFor="settings-email" className="field-label">
              Email
            </label>
            <input
              id="settings-email"
              type="email"
              value={email}
              readOnly
              disabled
              aria-describedby="settings-email-hint"
              className="text-input cursor-not-allowed opacity-65"
            />
            <p id="settings-email-hint" className="mt-1.5 text-[0.78rem] text-ink-mute">
              Email is used to sign in and can’t be changed during beta.
            </p>
          </div>
        </div>
      </section>

      {/* Pace */}
      <section className="card p-6 shadow-soft md:p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-peach text-on-peach">
            <Clock className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">Daily study pace</h2>
            <p className="text-[0.84rem] text-ink-mute">
              How much time do you want to give PlayToCourse on a normal day?
            </p>
          </div>
        </div>

        <fieldset className="mt-6">
          <legend className="sr-only">Daily study minutes</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {PACE_OPTIONS.map((option) => {
              const active = pace === option.minutes;
              return (
                <label
                  key={option.minutes}
                  className={cn(
                    "relative flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all",
                    active
                      ? "border-brand bg-lime/60 shadow-soft ring-1 ring-brand/30"
                      : "border-line bg-paper hover:border-line-strong hover:bg-paper-2",
                  )}
                >
                  <input
                    type="radio"
                    name="dailyMinutes"
                    value={option.minutes}
                    checked={active}
                    onChange={() => {
                      setPace(option.minutes);
                      if (saved) setSaved(false);
                    }}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-[0.98rem] font-bold tabular-nums",
                      active ? "bg-brand text-on-brand" : "bg-card text-ink-soft ring-1 ring-line",
                    )}
                  >
                    {option.minutes}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[0.95rem] font-semibold text-ink">{option.title}</span>
                      <span
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          active ? "border-brand bg-brand text-on-brand" : "border-line-strong bg-card text-transparent",
                        )}
                        aria-hidden
                      >
                        <CircleCheck className="h-4 w-4" />
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[0.82rem] leading-snug text-ink-soft">
                      {option.copy}
                    </span>
                    <span className="mt-1 block text-[0.74rem] font-semibold text-ink-mute">
                      {option.minutes} minutes per day
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <p className="mt-4 rounded-xl bg-paper-2 px-3.5 py-2.5 text-[0.82rem] leading-relaxed text-ink-soft">
          Your plan recalculates the moment you save — lessons you’ve finished or skipped by placement are never
          counted again. Changing pace doesn’t reset any progress.
        </p>
      </section>

      {/* Save bar */}
      <div className="sticky bottom-4 z-20">
        <div className="card flex flex-col gap-3 p-4 shadow-lift sm:flex-row sm:items-center sm:justify-between md:px-5">
          <div className="min-h-[24px] flex-1" aria-live="polite">
            {error ? (
              <p role="alert" className="flex items-start gap-2 text-[0.88rem] font-medium text-danger">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {error}
              </p>
            ) : saved && !dirty ? (
              <p className="flex items-center gap-2 text-[0.88rem] font-medium text-success">
                <CircleCheck className="h-4 w-4 shrink-0" aria-hidden />
                Saved. Your plan and greeting are up to date.
              </p>
            ) : dirty ? (
              <p className="text-[0.86rem] font-medium text-ink-soft">You have unsaved changes.</p>
            ) : (
              <p className="text-[0.86rem] text-ink-mute">Everything is up to date.</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {dirty && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setName(savedName);
                  setPace(savedPace);
                  setError(null);
                }}
                className="btn btn-ghost btn-sm"
              >
                Reset
              </button>
            )}
            <button type="submit" disabled={!dirty || saving || !nameValid} className="btn btn-primary btn-sm">
              {saving ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden />
                  Save changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    if (loading) return;
    setLoading(true);
    setError(null);
    const result = await apiRequest("/api/auth/logout", { method: "POST" });
    if (!result.ok && result.status !== 401) {
      setLoading(false);
      setError(result.error);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div>
      <button type="button" onClick={handleSignOut} disabled={loading} className="btn btn-secondary btn-sm">
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <LogOut className="h-4 w-4" aria-hidden />}
        {loading ? "Signing out…" : "Sign out"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-[0.82rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
