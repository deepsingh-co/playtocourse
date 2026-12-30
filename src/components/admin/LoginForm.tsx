"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { loginAdmin, type LoginState } from "@/app/studio-admin/actions";
import { Sticker } from "@/components/Sticker";
import { Logo } from "@/components/Logo";

const initialState: LoginState = { error: null };

export function LoginForm({
  next,
  showDemoHint,
  mockLocked = false,
  demoEmail,
  demoPassword,
}: {
  next: string;
  showDemoHint: boolean;
  mockLocked?: boolean;
  demoEmail: string;
  demoPassword: string;
}) {
  const [state, formAction, pending] = useActionState(loginAdmin, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="paper-grid relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute left-4 top-5 sm:left-7 sm:top-7">
        <Logo href="/" compact />
      </div>

      <div className="relative mt-14 w-full max-w-md sm:mt-0">
        <Sticker color="#FF5C77" rotate={6} className="absolute -top-5 right-5 z-20 min-h-[44px] px-4">
          PRIVATE ADMIN ONLY
        </Sticker>

        <div className="brut-card-lg overflow-hidden">
          <div className="window-chrome bg-ink text-paper">
            <span className="window-dot bg-coral" />
            <span className="window-dot bg-sun" />
            <span className="window-dot bg-lime" />
            <span className="ml-2 font-mono-code text-[11px] font-bold uppercase tracking-[0.14em] text-paper/80">
              secure_access.exe
            </span>
          </div>

          <div className="p-6 pt-7 sm:p-8">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 rotate-[-5deg] items-center justify-center rounded-2xl border-brut border-ink bg-lime shadow-brut">
                <Lock className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60">
                  Play To Course · Admin
                </p>
                <h1 className="mt-1 text-3xl font-black uppercase leading-none tracking-[-0.04em]">Unlock Studio</h1>
              </div>
            </div>

            <p className="mt-4 text-sm font-medium leading-relaxed text-ink/70">
              This area is restricted to the site owner. Sign in with your admin email and password to publish posts and
              manage channels.
            </p>

            <form action={formAction} className="mt-6 flex flex-col gap-4">
              <input type="hidden" name="next" value={next} />

              <div>
                <label htmlFor="admin-email" className="brut-label">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    autoFocus
                    defaultValue={state.email ?? ""}
                    placeholder="you@studio.com"
                    className="brut-input pl-9"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="brut-label">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    className="brut-input pl-9 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-paper transition-transform hover:-translate-y-[calc(50%+1px)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {state.error ? (
                <p
                  role="alert"
                  className="rounded-xl border-brut border-ink bg-coral px-3.5 py-2.5 text-sm font-black shadow-brut-sm"
                >
                  {state.error}
                </p>
              ) : null}

              <button type="submit" disabled={pending} className="brut-btn mt-1 w-full bg-lime py-3.5 text-base">
                {pending ? "Checking access…" : "Unlock Admin"}
                <ArrowRight className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
              </button>
            </form>

            {mockLocked ? (
              <div className="mt-5 rounded-xl border-2 border-dashed border-ink/40 bg-white/60 px-3.5 py-3 text-xs font-semibold leading-relaxed text-ink/70">
                <p className="flex items-center gap-1.5 font-black uppercase tracking-wide text-ink">
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                  Admin login locked on this deployment
                </p>
                <p className="mt-1.5">
                  Supabase environment variables are not configured yet. Add{" "}
                  <span className="font-mono-code">NEXT_PUBLIC_SUPABASE_URL</span>,{" "}
                  <span className="font-mono-code">NEXT_PUBLIC_SUPABASE_ANON_KEY</span> and{" "}
                  <span className="font-mono-code">ADMIN_EMAIL</span>, then redeploy to enable admin sign-in.
                </p>
              </div>
            ) : null}

            {showDemoHint ? (
              <div className="mt-5 rounded-xl border-2 border-dashed border-ink/40 bg-white/60 px-3.5 py-3 text-xs font-semibold leading-relaxed text-ink/70">
                <p className="flex items-center gap-1.5 font-black uppercase tracking-wide text-ink">
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                  Preview mode (Supabase not connected)
                </p>
                <p className="mt-1.5 font-mono-code text-[11px]">
                  {demoEmail} <span className="opacity-50">/</span> {demoPassword}
                </p>
                <p className="mt-1">Connect Supabase in .env.local to switch to real email + password auth.</p>
              </div>
            ) : null}
          </div>
        </div>

        <p className="mt-5 text-center font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/50">
          Session protected · Server verified · No public access
        </p>
      </div>
    </main>
  );
}
