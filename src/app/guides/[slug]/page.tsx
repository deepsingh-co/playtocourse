import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { GUIDES, getGuide, getRelatedGuides } from "@/content/guides";
import { getAuthUser } from "@/lib/auth/session";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  DEFAULT_OG_ALT,
  faqJsonLd,
  SITE_NAME,
} from "@/lib/seo";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return { title: "Guide not found", robots: { index: false, follow: false } };
  const canonical = `/guides/${guide.slug}`;
  return {
    title: guide.seoTitle,
    description: guide.description,
    keywords: guide.keywords,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      title: `${guide.title} · ${SITE_NAME}`,
      description: guide.description,
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt,
      authors: [SITE_NAME],
      tags: guide.keywords,
      images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.description,
      images: ["/og.png"],
    },
    robots: { index: true, follow: true },
  };
}

export default async function GuideArticlePage({ params }: { params: Params }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const user = await getAuthUser();
  const related = getRelatedGuides(guide);

  return (
    <div id="top" className="flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader signedIn={Boolean(user)} />
      <JsonLd
        data={[
          articleJsonLd({
            slug: guide.slug,
            title: guide.title,
            description: guide.description,
            category: guide.category,
            publishedAt: guide.publishedAt,
            updatedAt: guide.updatedAt,
            keywords: guide.keywords,
          }),
          faqJsonLd(guide.faqs),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Study guides", path: "/guides" },
            { name: guide.title, path: `/guides/${guide.slug}` },
          ]),
        ]}
      />

      <main id="main" className="flex-1 pb-4 pt-28 md:pt-36">
        <div className="page-container">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[0.84rem] font-medium text-ink-mute">
            <Link href="/" className="rounded-full px-1.5 py-1 transition-colors hover:text-ink">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            <Link href="/guides" className="rounded-full px-1.5 py-1 transition-colors hover:text-ink">
              Study guides
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            <span className="truncate text-ink-soft">{guide.category}</span>
          </nav>

          <header className="mt-6 max-w-3xl animate-fade-up">
            <div className="flex flex-wrap items-center gap-2 text-[0.78rem] font-semibold text-ink-mute">
              <span className="chip border-transparent bg-lime text-on-lime">{guide.category}</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                {guide.readingMinutes} min read
              </span>
            </div>
            <h1 className="mt-4 text-balance font-display text-[2.15rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[2.9rem]">
              {guide.title}
            </h1>
            <p className="mt-4 text-pretty text-[1.06rem] leading-relaxed text-ink-soft">{guide.dek}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.84rem] text-ink-mute">
              <span className="font-semibold text-ink-soft">By the PlayToCourse team</span>
              <span aria-hidden>·</span>
              <span>
                Published <time dateTime={guide.publishedAt}>{formatDate(guide.publishedAt)}</time>
              </span>
              {guide.updatedAt !== guide.publishedAt && (
                <>
                  <span aria-hidden>·</span>
                  <span>
                    Updated <time dateTime={guide.updatedAt}>{formatDate(guide.updatedAt)}</time>
                  </span>
                </>
              )}
            </div>
          </header>

          <div className="mt-10 grid grid-cols-1 items-start gap-10 border-t border-line pt-8 lg:grid-cols-[minmax(0,1fr)_270px] lg:gap-14">
            <article className="min-w-0 max-w-3xl">
              <section aria-labelledby="key-takeaways" className="rounded-[26px] border border-line bg-paper-2 p-5 md:p-7">
                <h2 id="key-takeaways" className="flex items-center gap-2 font-display text-[1.2rem] font-semibold tracking-[-0.015em] text-ink">
                  <Sparkles className="h-4 w-4 text-brand" aria-hidden />
                  Key takeaways
                </h2>
                <ul className="mt-4 grid gap-2.5">
                  {guide.keyTakeaways.map((takeaway) => (
                    <li key={takeaway} className="flex items-start gap-3 text-[0.95rem] leading-relaxed text-ink-soft">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime text-on-lime">
                        <Check className="h-3 w-3" aria-hidden />
                      </span>
                      <span>{takeaway}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <div className="mt-10 space-y-11">
                {guide.sections.map((section) => (
                  <section key={section.id} id={section.id} className="scroll-mt-28">
                    <h2 className="text-balance font-display text-[1.55rem] font-semibold leading-[1.15] tracking-[-0.022em] text-ink sm:text-[1.75rem]">
                      {section.heading}
                    </h2>
                    <div className="mt-4 space-y-4">
                      {section.paragraphs.map((paragraph) => (
                        <p key={paragraph.slice(0, 48)} className="text-pretty text-[1rem] leading-[1.78] text-ink-soft">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="mt-5 grid gap-2.5 rounded-2xl border border-line bg-card p-5">
                        {section.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-3 text-[0.95rem] leading-relaxed text-ink-soft">
                            <span className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {section.callout && (
                      <aside className="mt-6 flex items-start gap-3 rounded-2xl bg-peach/80 p-4 text-[0.94rem] leading-relaxed text-on-peach">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        <p>{section.callout}</p>
                      </aside>
                    )}
                  </section>
                ))}
              </div>

              <section id="faq" className="mt-14 scroll-mt-28 border-t border-line pt-10">
                <p className="eyebrow">
                  <HelpCircle className="h-3.5 w-3.5 text-brand" aria-hidden />
                  Questions readers ask
                </p>
                <h2 className="mt-2.5 font-display text-[1.7rem] font-semibold tracking-[-0.025em] text-ink sm:text-[2rem]">
                  Straight answers, no fluff.
                </h2>
                <div className="mt-6 space-y-3">
                  {guide.faqs.map((faq) => (
                    <details key={faq.q} open className="group card px-5 py-4 open:shadow-soft md:px-6">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[0.98rem] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                        <h3 className="text-[0.98rem] font-semibold leading-snug">{faq.q}</h3>
                        <span
                          aria-hidden
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper-2 text-ink-mute"
                        >
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <path d="M8 3v10M3 8h10" />
                          </svg>
                        </span>
                      </summary>
                      <p className="mt-3 text-[0.94rem] leading-relaxed text-ink-soft">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </section>

              <aside className="relative mt-12 overflow-hidden rounded-[28px] bg-[#1b2a14] p-6 text-[#f3f5e7] md:p-8">
                <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#b8c85e]/20 blur-3xl" />
                <div className="relative">
                  <p className="eyebrow text-[#b8c85e]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    Next step
                  </p>
                  <h2 className="mt-3 text-balance font-display text-[1.65rem] font-semibold leading-[1.1] tracking-[-0.022em]">
                    {guide.cta.title}
                  </h2>
                  <p className="mt-3 max-w-xl text-[0.95rem] leading-relaxed text-[#f3f5e7]/72">{guide.cta.body}</p>
                  <Link href={guide.cta.href} className="btn btn-lime mt-6">
                    {guide.cta.label}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </aside>
            </article>

            <aside className="hidden lg:sticky lg:top-28 lg:block">
              <div className="card p-5 shadow-soft">
                <p className="text-[0.72rem] font-bold uppercase tracking-[0.13em] text-ink-mute">On this page</p>
                <nav aria-label="On this page" className="mt-3.5">
                  <ul className="space-y-2 text-[0.86rem] leading-snug">
                    {guide.sections.map((section, index) => (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          className="flex items-start gap-2 rounded-lg px-1.5 py-1 text-ink-soft transition-colors hover:bg-paper-2 hover:text-ink"
                        >
                          <span className="mt-px w-4 shrink-0 text-right text-[0.72rem] font-bold tabular-nums text-ink-mute">
                            {index + 1}
                          </span>
                          <span>{section.heading.replace(/^\d+\.\s*/, "")}</span>
                        </a>
                      </li>
                    ))}
                    <li>
                      <a
                        href="#faq"
                        className="flex items-start gap-2 rounded-lg px-1.5 py-1 text-ink-soft transition-colors hover:bg-paper-2 hover:text-ink"
                      >
                        <span className="mt-px w-4 shrink-0 text-right text-[0.72rem] font-bold tabular-nums text-ink-mute">?</span>
                        <span>Questions readers ask</span>
                      </a>
                    </li>
                  </ul>
                </nav>
                <div className="mt-5 rounded-2xl bg-paper-2 p-4">
                  <p className="text-[0.84rem] font-semibold text-ink">Try it on a real lesson</p>
                  <p className="mt-1 text-[0.8rem] leading-relaxed text-ink-soft">
                    The library has ready-made courses with notes, quizzes and placement checks.
                  </p>
                  <Link href="/courses" className="btn btn-primary btn-sm mt-3 w-full">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden />
                    Browse courses
                  </Link>
                </div>
              </div>
            </aside>
          </div>

          {related.length > 0 && (
            <section className="mt-16 border-t border-line pt-10" aria-labelledby="related-guides">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">Keep reading</p>
                  <h2 id="related-guides" className="mt-2 font-display text-[1.7rem] font-semibold tracking-[-0.025em] text-ink sm:text-[2rem]">
                    More study guides
                  </h2>
                </div>
                <Link href="/guides" className="hidden items-center gap-1 text-[0.86rem] font-semibold text-brand link-underline sm:inline-flex">
                  All guides
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {related.map((item) => (
                  <article key={item.slug} className="card group relative p-6 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
                    <p className="text-[0.76rem] font-semibold text-ink-mute">
                      {item.category} · {item.readingMinutes} min read
                    </p>
                    <h3 className="mt-2 font-display text-[1.22rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                      <Link href={`/guides/${item.slug}`} className="outline-none after:absolute after:inset-0 hover:text-brand">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-[0.9rem] leading-relaxed text-ink-soft">{item.dek}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[0.84rem] font-semibold text-brand">
                      Read the guide
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </article>
                ))}
              </div>
              <Link href="/guides" className="mt-6 inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-brand link-underline sm:hidden">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                All study guides
              </Link>
            </section>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
