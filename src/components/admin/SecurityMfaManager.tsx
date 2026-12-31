"use client";

import { useCallback, useEffect, useState } from "react";
import { KeyRound, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface TotpFactor {
  id: string;
  friendly_name?: string;
  status: string;
}

export function SecurityMfaManager({
  supabaseMode,
  email,
  aal,
}: {
  supabaseMode: boolean;
  email: string;
  aal: "aal1" | "aal2";
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(supabaseMode);
  const [factors, setFactors] = useState<TotpFactor[]>([]);
  const [enrolling, setEnrolling] = useState(false);
  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const loadFactors = useCallback(async () => {
    if (!supabaseMode) return;
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) {
        toast(error.message, "error");
        return;
      }
      setFactors((data?.totp ?? []) as TotpFactor[]);
    } catch {
      toast("Could not load MFA factors.", "error");
    } finally {
      setLoading(false);
    }
  }, [supabaseMode, toast]);

  useEffect(() => {
    void loadFactors();
  }, [loadFactors]);

  async function startEnroll() {
    setEnrolling(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Play To Course Authenticator",
      });
      if (error || !data) {
        toast(error?.message || "Could not start 2FA enrollment.", "error");
        return;
      }
      setPendingFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setCode("");
    } catch {
      toast("Failed to initialize TOTP setup.", "error");
    } finally {
      setEnrolling(false);
    }
  }

  async function confirmEnroll(event: React.FormEvent) {
    event.preventDefault();
    if (!pendingFactorId || !/^\d{6}$/.test(code.trim())) {
      toast("Enter the 6-digit code shown in your authenticator app.", "error");
      return;
    }
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: pendingFactorId,
        code: code.trim(),
      });
      if (error) {
        toast(error.message || "Invalid 6-digit code.", "error");
        return;
      }
      toast("TOTP 2FA enabled on your admin account!", "success");
      setPendingFactorId(null);
      setQrCode(null);
      setSecret(null);
      setCode("");
      await loadFactors();
    } finally {
      setBusy(false);
    }
  }

  async function removeFactor(factorId: string) {
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) {
        toast(error.message || "Could not remove authenticator.", "error");
        return;
      }
      toast("Authenticator factor removed.", "info");
      await loadFactors();
    } finally {
      setBusy(false);
    }
  }

  const verifiedFactors = factors.filter((f) => f.status === "verified");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-ink/55">
          Security · {email}
        </p>
        <h1 className="mt-1.5 text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          Two-Factor Auth (TOTP)
        </h1>
        <p className="mt-2 max-w-2xl text-sm font-medium text-ink/70">
          Protect your single-owner admin vault with an authenticator app (Google Authenticator, 1Password, Authy) via
          Supabase MFA.
        </p>
      </div>

      <section className="brut-card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b-brut border-ink bg-lime px-4 py-3 sm:px-5">
          <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide">
            <ShieldCheck className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
            Account Assurance Level
          </p>
          <span className="brut-pill bg-paper">{aal.toUpperCase()}</span>
        </div>

        <div className="p-4 sm:p-6">
          {!supabaseMode ? (
            <p className="rounded-xl border-2 border-dashed border-ink/40 bg-white p-4 text-sm font-semibold text-ink/75">
              TOTP 2FA setup is available once Supabase Auth is connected (`NEXT_PUBLIC_SUPABASE_URL` &amp;
              `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
            </p>
          ) : loading ? (
            <p className="flex items-center gap-2 text-sm font-bold text-ink/65">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading MFA status…
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {verifiedFactors.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-black uppercase tracking-wide text-ink/60">Active Authenticator Apps</p>
                  {verifiedFactors.map((factor) => (
                    <div
                      key={factor.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-brut border-ink bg-lime/35 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-paper">
                          <KeyRound className="h-5 w-5" strokeWidth={2.6} />
                        </span>
                        <div>
                          <p className="text-sm font-black">{factor.friendly_name || "Authenticator App"}</p>
                          <p className="font-mono-code text-[11px] font-bold uppercase text-ink/60">
                            Verified · ID {factor.id.slice(0, 8)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void removeFactor(factor.id)}
                        className="brut-btn brut-btn-sm bg-coral px-3 py-2 text-[11px]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={3} />
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border-2 border-dashed border-ink/35 bg-white p-4 text-sm font-medium text-ink/75">
                  No authenticator app enrolled yet. Enable TOTP below to require a 6-digit code after password login.
                </p>
              )}

              {qrCode ? (
                <form
                  onSubmit={(e) => void confirmEnroll(e)}
                  className="flex flex-col gap-4 rounded-2xl border-brut border-ink bg-white p-4 sm:p-5"
                >
                  <p className="text-sm font-black uppercase">1. Scan this QR code in your authenticator app</p>
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <img
                      src={qrCode}
                      alt="TOTP QR code"
                      className="h-44 w-44 rounded-xl border-brut border-ink bg-white p-2"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black uppercase text-ink/60">Or enter this setup key manually:</p>
                      <code className="mt-1 block break-all rounded-lg border-2 border-ink bg-paper px-3 py-2 font-mono-code text-xs font-bold">
                        {secret}
                      </code>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="enroll-code" className="brut-label">
                      2. Enter the 6-digit code to verify
                    </label>
                    <input
                      id="enroll-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      className="brut-input max-w-[220px] font-mono-code text-xl font-black tracking-[0.25em]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={busy} className="brut-btn bg-lime px-5 py-2.5 text-sm">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Verify &amp; Activate 2FA
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setQrCode(null);
                        setSecret(null);
                        setPendingFactorId(null);
                      }}
                      className="brut-btn bg-paper px-4 py-2.5 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <button
                    type="button"
                    disabled={enrolling || busy}
                    onClick={() => void startEnroll()}
                    className="brut-btn bg-sun px-5 py-3 text-sm"
                  >
                    {enrolling ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    {verifiedFactors.length > 0 ? "Add Backup Authenticator" : "Enable Authenticator App (2FA)"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
