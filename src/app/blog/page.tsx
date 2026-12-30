import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, Download } from "lucide-react";
import { BlogExplorer } from "@/components/BlogExplorer";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { SITE_NAME, getSiteUrl } from "@/lib/config";
import { getAllPublishedPosts, toBlogCardData } from "@/lib/data";
import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

const BLOG_TITLE = "Creator Guides & Tutorials Blog";
const BLOG_DESCRIPTION =
  "Read in-depth blog guides based on real Instagram reels and YouTube videos — step-by-step breakdowns with prompts, PDFs, images, links and downloadable .md skills attached.";

export const metadata: Metadata = {
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    url: "/blog",
    siteName: SITE_NAME,
    title: `${BLOG_TITLE} | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — Creator Guides Blog` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BLOG_TITLE} | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
    images: ["/og.png"],
  },
};

export default async function BlogIndexPage() {
  const posts = await getAllPublishedPosts();
  const cards = posts.map(toBlogCardData);
  const base = getSiteUrl();
  const resourceCount = posts.reduce((sum, post) => sum + post.resources.length, 0);
  const channelCount = new Set(posts.map((post) => post.channel.id)).size;

  const jsonLd: Record<string, unknown>[] = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      "@id": `${base}/blog#blog`,
      name: `${SITE_NAME} — Creator Guides Blog`,
      description: BLOG_DESCRIPTION,
      url: absoluteUrl("/blog"),
      inLanguage: "en",
      publisher: { "@id": `${base}/#organization` },
      blogPost: posts.slice(0, 30).map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt || undefined,
        datePublished: post.created_at,
        url: absoluteUrl(`/blog/${post.slug}`),
        author: { "@type": "Person", name: post.channel.name },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Creator guides",
      numberOfItems: posts.length,
      itemListElement: cards.map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: post.title,
        url: absoluteUrl(`/blog/${post.slug}`),
      })),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={jsonLd} />
      <SiteHeader />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-6 pt-6 sm:px-6 sm:pt-9">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wide">
          <Link href="/" className="brut-pill bg-paper transition-colors hover:bg-sun">
            Home
          </Link>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <span className="brut-pill bg-sky" aria-current="page">
            Blog
          </span>
        </nav>

        <section className="brut-card-lg mt-4 overflow-hidden" aria-labelledby="blog-heading">
          <div className="window-chrome bg-coral">
            <span className="window-dot bg-paper" />
            <span className="window-dot bg-paper" />
            <span className="window-dot bg-paper" />
            <span className="ml-2 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] sm:text-[11px]">
              the_blog · creator guides &amp; resources
            </span>
          </div>
          <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:items-end">
            <div className="min-w-0">
              <span className="brut-pill bg-lime">Long-form · SEO-friendly · Free to read</span>
              <h1
                id="blog-heading"
                className="mt-4 text-[32px] font-black leading-[0.96] tracking-[-0.045em] sm:text-5xl lg:text-[56px]"
              >
                Creator guides you can
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10">read, search &amp; use.</span>
                  <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-sm bg-sun sm:h-4" aria-hidden="true" />
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-sm font-medium leading-relaxed text-ink/75 sm:text-base">
                Every post starts from a real creator video on Instagram or YouTube and expands it into a proper article:
                the context, the step-by-step method, the exact prompts and every downloadable resource in one place.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 min-[420px]:flex-row min-[420px]:flex-wrap">
                <Link href="/" className="brut-btn bg-sun px-5 py-3">
                  Browse creator channels
                </Link>
                <Link href="/tools/video-downloader" className="brut-btn bg-paper px-5 py-3">
                  <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  Video Downloader
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-1">
              {[
                { label: "Guides published", value: cards.length, bg: "bg-lime" },
                { label: "Creators featured", value: channelCount, bg: "bg-sky" },
                { label: "Resources attached", value: resourceCount, bg: "bg-lav" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`flex flex-col justify-between rounded-xl border-brut border-ink ${stat.bg} p-3 shadow-brut-sm sm:p-4 lg:flex-row lg:items-center lg:justify-between`}
                >
                  <span className="text-[10px] font-black uppercase leading-tight tracking-wide text-ink/70 sm:text-[11px]">
                    {stat.label}
                  </span>
                  <span className="mt-1 text-3xl font-black leading-none tracking-[-0.05em] lg:mt-0">{stat.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="all-guides-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">
                The archive
              </p>
              <h2
                id="all-guides-heading"
                className="mt-1 text-2xl font-black uppercase leading-none tracking-[-0.035em] sm:text-3xl"
              >
                All Guides ({cards.length})
              </h2>
            </div>
          </div>

          {cards.length > 0 ? (
            <div className="mt-5">
              <BlogExplorer posts={cards} />
            </div>
          ) : (
            <div className="brut-card mt-5 overflow-hidden">
              <div className="window-chrome bg-paper">
                <span className="window-dot bg-coral" />
                <span className="window-dot bg-sun" />
                <span className="window-dot bg-lime" />
                <span className="ml-2 font-mono-code text-[10px] font-bold uppercase tracking-wider text-ink/55">
                  blog.list · empty
                </span>
              </div>
              <div className="flex flex-col items-center px-5 py-12 text-center">
                <span className="flex h-16 w-16 rotate-[-4deg] items-center justify-center rounded-2xl border-brut border-ink bg-sun shadow-brut">
                  <BookOpenText className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-2xl font-black uppercase tracking-tight">No guides published yet</h3>
                <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ink/70">
                  The first real creator guides are on their way. Browse the connected channels or try the video
                  downloader while you wait.
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  <Link href="/" className="brut-btn bg-lime px-5 py-2.5">
                    Browse channels
                    <ArrowRight className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  </Link>
                  <Link href="/tools/video-downloader" className="brut-btn bg-paper px-5 py-2.5">
                    <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    Open Video Downloader
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="mt-12" aria-labelledby="blog-tool-heading">
          <div className="brut-card overflow-hidden bg-ink text-paper">
            <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div>
                <span className="brut-pill bg-sun text-ink">Free tool</span>
                <h2 id="blog-tool-heading" className="mt-3 text-xl font-black uppercase leading-tight tracking-tight sm:text-2xl">
                  Want the video or its thumbnail offline too?
                </h2>
                <p className="mt-1.5 max-w-xl text-sm font-medium text-paper/75">
                  Paste any YouTube or Instagram link into the downloader to save the MP4 and the original thumbnail.
                </p>
              </div>
              <Link href="/tools/video-downloader" className="brut-btn bg-lime px-5 py-3 text-sm text-ink md:justify-self-end">
                <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Open Video Downloader
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
