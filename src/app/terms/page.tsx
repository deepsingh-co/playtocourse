import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, DEFAULT_OG_ALT, SITE_NAME } from "@/lib/seo";

const DESCRIPTION = "The rules for using PlayToCourse — written to be read, not skimmed past.";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: DESCRIPTION,
  alternates: { canonical: "/terms" },
  openGraph: {
    type: "website",
    url: "/terms",
    siteName: SITE_NAME,
    title: `Terms of Service · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
};

const UPDATED = "December 25, 2026";

export default function TermsPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Terms of Service", path: "/terms" },
        ])}
      />
      <div className="page-narrow">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <FileText className="h-3.5 w-3.5 text-brand" aria-hidden />
            Legal
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] font-semibold leading-[1.03] tracking-[-0.035em] text-ink sm:text-[3rem]">
            Terms of <span className="font-serif text-[1.08em] font-normal italic text-brand">service.</span>
          </h1>
          <p className="mt-4 text-[1rem] leading-relaxed text-ink-soft">
            These terms govern your use of PlayToCourse. We’ve kept them as clear as we can — no hidden clauses
            designed to trip you up.
          </p>
          <p className="mt-3 text-[0.82rem] font-medium text-ink-mute">Last updated: {UPDATED}</p>
        </div>

        <article className="prose-page card mt-9 p-6 md:p-10">
          <h2 className="!mt-0">1. Agreement</h2>
          <p>
            By creating an account or using PlayToCourse (“the Service”), you agree to these Terms of Service and our{" "}
            <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use the Service. You must
            be at least 13 years old (or the minimum digital age in your country) and, if a minor, have permission
            from a parent or guardian.
          </p>

          <h2>2. What PlayToCourse is</h2>
          <p>
            PlayToCourse is a study tool that organises public YouTube videos into lessons, study notes, quizzes, a
            placement check and a daily learning plan. Videos are hosted and played by YouTube; PlayToCourse does not
            download, re-upload or distribute video files. We are not affiliated with, endorsed by, or sponsored by
            YouTube, Google, or the creators of videos unless we say so explicitly.
          </p>
          <p>
            Curated courses are written by us. Imported courses are generated from the video’s public metadata,
            captions and chapters. When AI authoring is not enabled, imported courses are clearly labelled
            “Guide mode” and contain only chapter/time-based outlines and prompts for your own notes.
          </p>

          <h2>3. Your account</h2>
          <ul>
            <li>Provide accurate information and keep your password confidential.</li>
            <li>You are responsible for activity under your account. Tell us promptly if you suspect unauthorised access.</li>
            <li>Do not share, sell or transfer accounts, or create accounts automatically or in bulk.</li>
            <li>You may stop using the Service at any time and ask us to delete your account.</li>
          </ul>

          <h2>4. Acceptable use</h2>
          <p>To keep PlayToCourse safe and available for everyone, you agree not to:</p>
          <ul>
            <li>Break any law or infringe anyone’s rights, including intellectual property rights.</li>
            <li>Use the Service to harass, threaten, or post unlawful or harmful content in notes or names.</li>
            <li>Scrape, crawl, overload or automate access in a way that bypasses rate limits or harms the Service.</li>
            <li>Circumvent security controls, probe for vulnerabilities without permission, or interfere with other users’ accounts.</li>
            <li>Resell the Service or present it as your own without written permission.</li>
          </ul>
          <p>
            Imports are subject to fair-use limits shown in the app (currently 15 imports per hour per network and 25
            per day per account). We may adjust limits to protect the Service.
          </p>

          <h2>5. Your content</h2>
          <p>
            You keep all rights to the notes you write and any other content you submit. You give PlayToCourse a
            limited licence to store, process and display that content solely to operate the Service for you. Your
            notes are private to your account; we do not publish them or use them to train AI models.
          </p>
          <p>
            You are responsible for what you write. Do not paste content you do not have the right to share, such as
            paid course materials or other people’s private information.
          </p>

          <h2>6. Third-party videos and content</h2>
          <p>
            Videos, thumbnails, channel names and transcripts belong to their respective creators and are made
            available through YouTube’s public services. PlayToCourse does not control and is not responsible for
            third-party content, its accuracy, or its availability. If a creator removes or restricts a video, the
            lesson’s embedded player may stop working, though your notes and progress remain.
          </p>
          <p>
            Study notes and quizzes are study aids, not a substitute for the video itself. AI-assisted content can
            contain mistakes; if something in a note or quiz seems wrong, trust the source video and let us know.
          </p>

          <h2>7. Free beta and changes to the Service</h2>
          <p>
            PlayToCourse is currently free during its beta. We may add, change or remove features, and we may introduce
            paid plans in the future with advance notice. We will never charge you without your explicit agreement.
            Because this is a beta, the Service is provided “as is” and may occasionally be unavailable or change
            unexpectedly.
          </p>

          <h2>8. Termination</h2>
          <p>
            You may stop using the Service at any time. We may suspend or close accounts that seriously or repeatedly
            violate these terms, that put the Service or other users at risk, or where required by law. Where
            reasonable, we will tell you why and give you a chance to export notes first.
          </p>

          <h2>9. Disclaimers</h2>
          <p>
            To the fullest extent permitted by law, PlayToCourse is provided without warranties of any kind, whether
            express or implied, including fitness for a particular purpose, accuracy, or uninterrupted availability.
            We do not warrant that completing a course will produce any particular educational or employment outcome.
          </p>

          <h2>10. Limitation of liability</h2>
          <p>
            To the fullest extent permitted by law, PlayToCourse and its operators will not be liable for indirect,
            incidental, special or consequential damages, or for loss of data, profits or opportunities arising from
            your use of the Service. Because the Service is currently provided free of charge, our total liability for
            any claim is limited to the greater of the amount you paid us in the twelve months before the claim
            (currently zero) or the minimum amount required by applicable law. Nothing in these terms limits liability
            that cannot be limited by law.
          </p>

          <h2>11. Changes to these terms</h2>
          <p>
            We may update these terms as the Service evolves. When we do, we will revise the date at the top of this
            page and, for meaningful changes, notify you in the app before they take effect. If you keep using
            PlayToCourse after changes take effect, the updated terms apply.
          </p>

          <h2>12. Contact</h2>
          <p>
            Questions about these terms? Email <a href="mailto:hello@playtocourse.com">hello@playtocourse.com</a>. See
            also our <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </article>

        <p className="mt-6 text-center text-[0.82rem] text-ink-mute">
          See also: <Link href="/privacy" className="link-underline">Privacy Policy</Link>
        </p>
      </div>
    </MarketingShell>
  );
}
