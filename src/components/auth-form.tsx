"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CircleAlert, Eye, EyeOff, LoaderCircle, Lock, Mail, User } from "lucide-react";
import { apiRequest } from "@/lib/client-api";

type Mode = "login" | "signup";

export function AuthForm({ mode, nextPath }: { mode: Mode; nextPath: string }) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const otherHref =
    (isSignup ? "/login" : "/signup") + (nextPath !== "/dashboard" ? `?next=${encodeURIComponent(nextPath)}` : "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);

    if (!isSignup && password.length === 0) {
      setError("Enter your password.");
      return;
    }
    if (isSignup && password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }

    setLoading(true);
    const result = await apiRequest<{ ok: boolean }>(`/api/auth/${mode}`, {
      body: isSignup ? { name, email, password } : { email, password },
    });

    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }

    router.replace(nextPath);
    router.refresh();
  }

  return (
    <div className="animate-fade-up">
      <p className="eyebrow">{isSignup ? "Create your account" : "Welcome back"}</p>
      <h1 className="mt-3 font-display text-[2.1rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
        {isSignup ? (
          <>
            Start finishing{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-brand">courses.</span>
          </>
        ) : (
          <>
            Pick up where you{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-brand">left off.</span>
          </>
        )}
      </h1>
      <p className="mt-3 text-[0.96rem] leading-relaxed text-ink-soft">
        {isSignup
          ? "Free during beta. Create an account to build courses, take placement checks and keep your notes in one calm place."
          : "Sign in to see today’s plan, continue a lesson, or review the notes you’ve written."}
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        {error && (
          <div role="alert" className="alert-error flex items-start gap-2">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        {isSignup && (
          <div>
            <label htmlFor="auth-name" className="field-label">
              Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" aria-hidden />
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ada Lovelace"
                className="text-input !pl-10"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="field-label">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" aria-hidden />
            <input
              id="auth-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="text-input !pl-10"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="auth-password" className="field-label">
              Password
            </label>
            {isSignup && <span className="mb-1.5 text-[0.76rem] text-ink-mute">10+ characters, letters &amp; numbers</span>}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" aria-hidden />
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={isSignup ? 10 : 1}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isSignup ? "At least 10 characters" : "Your password"}
              className="text-input !pl-10 !pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-paper-2 hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary btn-lg btn-block !mt-6">
          {loading ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
              {isSignup ? "Creating your account…" : "Signing you in…"}
            </>
          ) : (
            <>
              {isSignup ? "Create free account" : "Sign in"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-[0.9rem] text-ink-soft">
        {isSignup ? "Already have an account?" : "New to PlayToCourse?"}{" "}
        <Link href={otherHref} className="link-underline font-semibold text-ink">
          {isSignup ? "Sign in" : "Create a free account"}
        </Link>
      </p>
    </div>
  );
}
