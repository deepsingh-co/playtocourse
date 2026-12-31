"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { loginAdmin, verifyAdminMfa, type LoginState } from "@/app/studio-admin/actions";
import { Sticker } from "@/components/Sticker";
import { Logo } from "@/components/Logo";

export function LoginForm({
  next,
  initialMfa = false,
  initialError = null,
  showDemoHint,
  mockLocked = false,
  demoEmail,
  demoPassword,
}: {
  next: string;
  initialMfa?: boolean;
  initialError?: string | null;
  showDemoHint: boolean;
  mockLocked?: boolean;
  demoEmail: string;
  demoPassword: string;
}) {
  const [loginState, loginAction, loginPending] = useActionState<LoginState, FormData>(loginAdmin, {
    error: initialError,
    mfaRequired: false,
  });
  const [mfaState, mfaAction, mfaPending] = useActionState<LoginState, FormData>(verifyAdminMfa, {
    error: null,
    mfaRequired: initialMfa,
  });
  const [showPassword, setShowPassword] = useState(false);

  const showMfaStep = Boolean(loginState.mfaRequired || (initialMfa && mfaState.mfaRequired !== false));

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
              {showMfaStep ? "totp_verify.exe" : "secure_access.exe"}
            </span>
          </div>

          <div className="p-6 pt-7 sm:p-8">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 rotate-[-5deg] items-center justify-center rounded-2xl border-brut border-ink bg-lime shadow-brut">
                {showMfaStep ? (
                  <KeyRound className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <Lock className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60">
                  Play To Course · Owner Vault
                </p>
                <h1 className="mt-1 text-3xl font-black uppercase leading-none tracking-[-0.04em]">
                  {showMfaStep ? "Verify 2FA" : "Unlock Studio"}
                </h1>
              </div>
            </div>

            {showMfaStep ? (
              <>
                <p className="mt-4 text-sm font-medium leading-relaxed text-ink/70">
                  Enter the 6-digit verification code from your authenticator app to finish signing in.
                </p>

                <form action={mfaAction} className="mt-6 flex flex-col gap-4">
                  <input type="hidden" name="next" value={next} />

                  <div>
                    <label htmlFor="admin-mfa-code" className="brut-label">
                      Authenticator Code
                    </label>
                    <input
                      id="admin-mfa-code"
                      name="code"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      autoComplete="one-time-code"
                      autoFocus
                      placeholder="123456"
                      className="brut-input text-center font-mono-code text-2xl font-black tracking-[0.3em]"
                    />
                  </div>

                  {mfaState.error ? (
                    <p
                      role="alert"
                      className="rounded-xl border-brut border-ink bg-coral px-3.5 py-2.5 text-sm font-black shadow-brut-sm"
                    >
                      {mfaState.error}
                    </p>
                  ) : null}

                  <button type="submit" disabled={mfaPending} className="brut-btn mt-1 w-full bg-lime py-3.5 text-base">
                    {mfaPending ? "Verifying…" : "Verify & Enter Vault"}
                    <ArrowRight className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm font-medium leading-relaxed text-ink/70">
                  Restricted strictly to the single whitelisted owner email. Non-owner accounts are rejected with 403
                  Forbidden and signed out automatically.
                </p>

                <form action={loginAction} className="mt-6 flex flex-col gap-4">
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
                        defaultValue={loginState.email ?? ""}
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

                  {loginState.error ? (
                    <p
                      role="alert"
                      className="rounded-xl border-brut border-ink bg-coral px-3.5 py-2.5 text-sm font-black shadow-brut-sm"
                    >
                      {loginState.error}
                    </p>
                  ) : null}

                  <button type="submit" disabled={loginPending} className="brut-btn mt-1 w-full bg-lime py-3.5 text-base">
                    {loginPending ? "Checking access…" : "Unlock Admin"}
                    <ArrowRight className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                  </button>
                </form>
              </>
            )}

            {mockLocked ? (
              <div className="mt-5 rounded-xl border-2 border-dashed border-ink/40 bg-white/60 px-3.5 py-3 text-xs font-semibold leading-relaxed text-ink/70">
                <p className="flex items-center gap-1.5 font-black uppercase tracking-wide text-ink">
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                  Admin login locked on this deployment
                </p>
                <p className="mt-1.5">
                  Add <span className="font-mono-code">NEXT_PUBLIC_SUPABASE_URL</span>,{" "}
                  <span className="font-mono-code">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>,{" "}
                  <span className="font-mono-code">ADMIN_SECRET_PATH</span>, and{" "}
                  <span className="font-mono-code">ADMIN_EMAIL</span>, then redeploy.
                </p>
              </div>
            ) : null}

            {showDemoHint && !showMfaStep ? (
              <div className="mt-5 rounded-xl border-2 border-dashed border-ink/40 bg-white/60 px-3.5 py-3 text-xs font-semibold leading-relaxed text-ink/70">
                <p className="flex items-center gap-1.5 font-black uppercase tracking-wide text-ink">
                  <ShieldCheck className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                  Local preview mode (Supabase not connected)
                </p>
                <p className="mt-1.5 font-mono-code text-[11px]">
                  {demoEmail} <span className="opacity-50">/</span> {demoPassword}
                </p>
                <p className="mt-1">Connect Supabase in .env.local to enable real Auth + TOTP 2FA.</p>
              </div>
            ) : null}
          </div>
        </div>

        <p className="mt-5 text-center font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/50">
          noindex · Single-owner whitelist · Server verified
        </p>
      </div>
    </main>
  );
}
