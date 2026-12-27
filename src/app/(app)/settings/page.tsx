import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Mail, Settings, ShieldCheck } from "lucide-react";
import { SettingsForm, SignOutButton } from "@/components/settings-panel";
import { getAuthUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Settings",
  description: "Update your name, daily study pace and account preferences.",
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/settings");

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-4xl">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <Settings className="h-3.5 w-3.5 text-brand" aria-hidden />
            Settings
          </p>
          <h1 className="mt-2.5 text-balance font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.032em] text-ink sm:text-[2.5rem]">
            Make PlayToCourse fit{" "}
            <span className="font-serif text-[1.07em] font-normal italic text-brand">your day.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-ink-soft">
            Your name, your pace, your plan. Nothing here is public, and nothing is shared with anyone else.
          </p>
        </div>

        <SettingsForm initialName={user.name} initialDailyMinutes={user.dailyMinutes} email={user.email} />

        {/* Account */}
        <section className="card mt-5 p-6 shadow-soft md:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-paper-2 text-brand">
              <ShieldCheck className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">Account</h2>
              <p className="text-[0.84rem] text-ink-mute">Sign-in details and session controls.</p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-paper-2 p-4">
              <dt className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Email</dt>
              <dd className="mt-1.5 truncate text-[0.9rem] font-semibold text-ink">{user.email}</dd>
            </div>
            <div className="rounded-2xl bg-paper-2 p-4">
              <dt className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Member since</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">{formatDate(user.createdAt)}</dd>
            </div>
            <div className="rounded-2xl bg-paper-2 p-4">
              <dt className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink-mute">Plan</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">Free during beta</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-5 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-[0.86rem] leading-relaxed text-ink-soft">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <p className="max-w-md">
                Want your account and everything in it deleted? Email{" "}
                <a href="mailto:hello@playtocourse.com" className="font-semibold text-brand link-underline">
                  hello@playtocourse.com
                </a>{" "}
                from this address. See our{" "}
                <Link href="/privacy" className="font-semibold text-ink link-underline">
                  Privacy Policy
                </Link>{" "}
                for details.
              </p>
            </div>
            <SignOutButton />
          </div>
        </section>
      </div>
    </div>
  );
}
