import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Download, Handshake, Lightbulb, Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { SITE_NAME, getSiteUrl } from "@/lib/config";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

const CONTACT_TITLE = "Contact Us — Suggest a Creator, Report an Issue or Say Hello";
const CONTACT_DESCRIPTION =
  "Get in touch with the Play To Course team. Suggest an Instagram or YouTube creator to feature, report a broken link or mistake, share feedback on the video downloader, or ask about collaborations.";

export const metadata: Metadata = {
  title: "Contact",
  description: CONTACT_DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: {
    type: "website",
    url: "/contact",
    siteName: SITE_NAME,
    title: `${CONTACT_TITLE} | ${SITE_NAME}`,
    description: CONTACT_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — Contact` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${CONTACT_TITLE} | ${SITE_NAME}`,
    description: CONTACT_DESCRIPTION,
    images: ["/og.png"],
  },
};

const REASONS = [
  {
    icon: Lightbulb,
    title: "Suggest a creator",
    desc: "Send an Instagram handle or YouTube channel link you want broken down into a blog guide with resources.",
    bg: "bg-sun",
  },
  {
    icon: MessageSquareText,
    title: "Report a mistake",
    desc: "Found a broken link, a wrong step or an outdated prompt? Tell us the guide name and we will fix it fast.",
    bg: "bg-sky",
  },
  {
    icon: Handshake,
    title: "Creator or brand collab",
    desc: "Creators can send their own resources (prompts, PDFs, skills) to attach to their guide. Brands: happy to talk.",
    bg: "bg-lav",
  },
];

export default function ContactPage() {
  const base = getSiteUrl();
  const jsonLd: Record<string, unknown>[] = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: `Contact ${SITE_NAME}`,
      description: CONTACT_DESCRIPTION,
      url: absoluteUrl("/contact"),
      inLanguage: "en",
      isPartOf: { "@id": `${base}/#website` },
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={jsonLd} />
      <SiteHeader />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-6 pt-5 sm:px-6 sm:pt-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wide">
          <Link href="/" className="brut-pill bg-paper transition-colors hover:bg-sun">
            Home
          </Link>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <span className="brut-pill bg-sky" aria-current="page">
            Contact
          </span>
        </nav>

        <header className="brut-card-lg relative mt-4 overflow-hidden">
          <div className="window-chrome bg-lime">
            <span className="window-dot bg-coral" />
            <span className="window-dot bg-sun" />
            <span className="window-dot bg-sky" />
            <span className="ml-2 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] sm:text-[11px]">
              contact_us · we read every message
            </span>
          </div>
          <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-center">
            <div className="min-w-0">
              <span className="brut-pill bg-sun">Free · No account needed</span>
              <h1 className="mt-4 text-[32px] font-black leading-[0.96] tracking-[-0.045em] sm:text-5xl lg:text-[54px]">
                Got a creator to suggest
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10">or something to fix?</span>
                  <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-sm bg-lime sm:h-4" aria-hidden="true" />
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-ink/75 sm:text-base">
                Send us the Instagram handle or YouTube channel you want turned into a blog guide, report a broken
                resource, or just say hi. Fill the form and your message goes straight to our inbox.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="brut-pill bg-paper">
                  <Clock className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  Usually replies within 1–2 days
                </span>
                <span className="brut-pill bg-paper">
                  <ShieldCheck className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  No spam, ever
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-2xl border-brut border-ink bg-white p-4 shadow-brut sm:p-5">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/55">
                  What happens next
                </p>
                <ol className="mt-3 space-y-2.5">
                  {[
                    { step: "1", text: "You send the form — it lands in our inbox instantly.", bg: "bg-sun" },
                    { step: "2", text: "We read it and reply by email if needed.", bg: "bg-sky" },
                    { step: "3", text: "Suggested creators get added as guides + resources.", bg: "bg-lime" },
                  ].map((item) => (
                    <li key={item.step} className={`flex items-start gap-3 rounded-xl border-2 border-ink ${item.bg} p-2.5 shadow-brut-sm`}>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-paper font-mono-code text-xs font-black">
                        {item.step}
                      </span>
                      <span className="text-[13px] font-bold leading-snug">{item.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <Sticker
                color="#FF5C77"
                rotate={6}
                className="absolute -right-2 -top-5 z-10 hidden min-h-[40px] px-4 text-[9px] sm:inline-flex"
              >
                SAY HELLO!
              </Sticker>
            </div>
          </div>
        </header>

        <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <ContactForm />

          <aside className="flex flex-col gap-5" aria-label="Contact information">
            <section className="brut-card overflow-hidden">
              <div className="border-b-brut border-ink bg-sky px-4 py-2.5">
                <p className="flex items-center gap-2 font-mono-code text-[10px] font-black uppercase tracking-[0.14em]">
                  <Mail className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  What to write about
                </p>
              </div>
              <ul className="flex flex-col gap-3 p-4">
                {REASONS.map((reason) => {
                  const Icon = reason.icon;
                  return (
                    <li key={reason.title} className="flex items-start gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink ${reason.bg} shadow-brut-sm`}>
                        <Icon className="h-[18px] w-[18px]" strokeWidth={2.7} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-black uppercase leading-tight tracking-tight">{reason.title}</span>
                        <span className="mt-0.5 block text-xs font-medium leading-snug text-ink/70">{reason.desc}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="brut-card overflow-hidden">
              <div className="border-b-brut border-ink bg-sun px-4 py-2.5">
                <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.14em]">
                  Suggesting a creator? Include this
                </p>
              </div>
              <div className="p-4">
                <ul className="space-y-2 text-[13px] font-semibold leading-snug text-ink/80">
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="font-black">
                      →
                    </span>
                    The exact handle (e.g. <span className="font-mono-code font-bold">@creator</span>) or channel link
                  </li>
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="font-black">
                      →
                    </span>
                    Platform: Instagram or YouTube
                  </li>
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="font-black">
                      →
                    </span>
                    One video or reel link you want covered first
                  </li>
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="font-black">
                      →
                    </span>
                    Any prompt, PDF or skill file that should be attached
                  </li>
                </ul>
                <p className="mt-3 rounded-xl border-2 border-dashed border-ink/25 bg-white/60 px-3 py-2 text-[11px] font-semibold leading-relaxed text-ink/60">
                  Only public creator content is covered. We do not host private, paid or copyrighted course material.
                </p>
              </div>
            </section>

            <section className="brut-card overflow-hidden bg-ink text-paper">
              <div className="p-4">
                <span className="brut-pill bg-lime text-ink">Free tool</span>
                <p className="mt-2.5 text-base font-black uppercase leading-tight tracking-tight">
                  Looking for the video downloader?
                </p>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-paper/70">
                  Paste any YouTube or Instagram link to save the video and its thumbnail.
                </p>
                <Link
                  href="/tools/video-downloader"
                  className="brut-btn brut-btn-sm mt-3 w-full bg-lime px-3 py-2 text-[11px] text-ink"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  Open Video Downloader
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
