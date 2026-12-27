import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, DEFAULT_OG_ALT, SITE_NAME } from "@/lib/seo";

const DESCRIPTION = "How PlayToCourse collects, uses and protects your data — in plain language.";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    url: "/privacy",
    siteName: SITE_NAME,
    title: `Privacy Policy · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
};

const UPDATED = "December 25, 2026";

export default function PrivacyPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy" },
        ])}
      />
      <div className="page-narrow">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden />
            Legal
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] font-semibold leading-[1.03] tracking-[-0.035em] text-ink sm:text-[3rem]">
            Privacy, in <span className="font-serif text-[1.08em] font-normal italic text-brand">plain language.</span>
          </h1>
          <p className="mt-4 text-[1rem] leading-relaxed text-ink-soft">
            We collect only what PlayToCourse needs to work, we never sell it, and we never use your private notes
            for anything other than showing them back to you. This page explains exactly what that means.
          </p>
          <p className="mt-3 text-[0.82rem] font-medium text-ink-mute">Last updated: {UPDATED}</p>
        </div>

        <article className="prose-page card mt-9 p-6 md:p-10">
          <h2 className="!mt-0">1. What we collect</h2>
          <h3>When you create an account</h3>
          <ul>
            <li>
              <strong>Name and email address</strong> — to identify your account, greet you on Today and sign you in.
            </li>
            <li>
              <strong>Password</strong> — stored only as a slow, salted bcrypt hash (cost 12). We never keep or log the
              plain password and cannot read it.
            </li>
          </ul>
          <h3>While you learn</h3>
          <ul>
            <li>
              <strong>Courses you enroll in</strong>, which lessons you have completed or skipped through placement,
              and your chosen daily pace.
            </li>
            <li>
              <strong>Notes you write</strong>, together with the lesson and video timestamp they belong to.
            </li>
            <li>
              <strong>Quiz and placement answers</strong>, your score, and when the attempt happened. We store whether an
              answer was right for your statistics; we do not build a profile of you for advertising.
            </li>
            <li>
              <strong>Achievements</strong> — when you finish a course, we store the trophy, star rating and completion
              date so it stays on your trophy shelf.
            </li>
            <li>
              <strong>Courses you import</strong> — the YouTube link, the video’s public title, channel name and
              thumbnail, plus the generated lesson content.
            </li>
          </ul>
          <h3>Security and operations</h3>
          <ul>
            <li>
              <strong>Session records</strong>: an opaque random token lives in a secure, HttpOnly cookie; the database
              stores only its SHA-256 hash, with an expiry date 30 days after sign-in.
            </li>
            <li>
              <strong>Rate-limit counters</strong>: to stop abuse we count requests per action using a keyed HMAC hash
              of your IP address and account identifier. Raw IP addresses are not stored, and the hash is not
              reversible without our server secret.
            </li>
          </ul>

          <h2>2. Cookies you receive</h2>
          <ul>
            <li>
              <strong>Session cookie</strong> (<code>playtocourse_session</code>, or <code>__Host-playtocourse_session</code>{" "}
              over HTTPS) — keeps you signed in. HttpOnly, SameSite=Lax, Secure in production.
            </li>
            <li>
              <strong>CSRF cookie</strong> (<code>playtocourse_csrf</code>) — a random value paired with a request header
              so other sites cannot submit actions as you. It contains no personal data.
            </li>
            <li>
              <strong>Theme preference</strong> (<code>playtocourse_theme</code>, light or dark) — remembers your display
              choice.
            </li>
          </ul>
          <p>
            We do not use advertising cookies, cross-site trackers or third-party analytics scripts. There is no
            tracking pixel on this site.
          </p>

          <h2>3. YouTube and third parties</h2>
          <p>
            Videos play through YouTube’s privacy-enhanced embed at <code>youtube-nocookie.com</code>. When you press
            play, YouTube may set its own cookies and receives your IP address and playback information under{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Google’s Privacy Policy
            </a>
            . Course thumbnails are loaded from YouTube’s image servers. We do not send your name, email or notes to
            YouTube.
          </p>
          <p>
            To build a course from a link, our server fetches the video’s public metadata and captions from YouTube.
            If the site operator has enabled AI course authoring, the video’s public transcript and title are sent to
            the configured AI provider to draft notes and quiz questions. Your personal notes are never sent to any
            AI provider.
          </p>
          <p>
            Our hosting provider and database provider process data on our behalf so the service can run. We do not
            sell or rent personal data to anyone.
          </p>

          <h2>4. How we use your data</h2>
          <ul>
            <li>To provide your account, save progress, notes, quiz attempts and achievements, and build your daily study plan.</li>
            <li>To protect the service: rate limiting, detecting abuse and keeping logs for troubleshooting.</li>
            <li>To send essential service messages if we ever have to (for example a security notice). We do not send marketing emails.</li>
          </ul>

          <h2>5. Legal bases (EEA/UK visitors)</h2>
          <p>
            Where data protection law requires a legal basis, we rely on <strong>contract</strong> (providing the
            learning service you signed up for), <strong>legitimate interests</strong> (keeping the service secure and
            preventing abuse), and <strong>consent</strong> where we ask for it. You can withdraw consent at any time.
          </p>

          <h2>6. How long we keep it</h2>
          <ul>
            <li>Account, notes, progress, quiz attempts and achievements: while your account is active.</li>
            <li>Expired sessions and stale rate-limit counters: cleaned up automatically and in any case no later than 30 days after they expire.</li>
            <li>When you ask us to delete your account, we remove your account and everything linked to it within 30 days, except where the law requires us to keep a record.</li>
          </ul>

          <h2>7. Security</h2>
          <p>
            Passwords are hashed with bcrypt, sessions are stored hashed and sent only over encrypted connections in
            production, every state-changing request is checked for same-origin and CSRF tokens, and responses carry a
            strict Content Security Policy and other security headers. No system is perfect; if you believe you have
            found a vulnerability, please tell us at{" "}
            <a href="mailto:hello@playtocourse.com">hello@playtocourse.com</a>.
          </p>

          <h2>8. Your choices and rights</h2>
          <p>
            You can update your name and daily pace in{" "}
            <Link href="/settings">Settings</Link>, delete individual notes on the{" "}
            <Link href="/notes">Notes</Link> page, and log out at any time. Depending on where you live, you may also
            have the right to access, correct, export or delete your personal data, or to object to certain
            processing. Email us and we will respond within the timeframe required by law. You may also complain to
            your local data protection authority.
          </p>

          <h2>9. Children</h2>
          <p>
            PlayToCourse is not directed at children under 13 (or the minimum age in your country). If you are a minor,
            use the service only with the involvement of a parent or guardian.
          </p>

          <h2>10. Changes to this policy</h2>
          <p>
            If we make a meaningful change, we will update the date at the top of this page and, where appropriate,
            let you know inside the app. Continuing to use PlayToCourse after a change means you accept the updated
            policy.
          </p>

          <h2>11. Contact</h2>
          <p>
            Questions about privacy? Email{" "}
            <a href="mailto:hello@playtocourse.com">hello@playtocourse.com</a> or read more{" "}
            <Link href="/about">about PlayToCourse</Link>.
          </p>
        </article>

        <p className="mt-6 text-center text-[0.82rem] text-ink-mute">
          See also: <Link href="/terms" className="link-underline">Terms of Service</Link>
        </p>
      </div>
    </MarketingShell>
  );
}
