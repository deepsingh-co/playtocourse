import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpenText,
  ChevronDown,
  Download,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { BlogCard } from "@/components/BlogCard";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { JsonLd } from "@/components/JsonLd";
import { MarkdownLite } from "@/components/MarkdownLite";
import { PlatformIcon, PlatformPill, ResourceBadges, VerifiedSeal } from "@/components/PlatformBadges";
import { ResourceHub } from "@/components/ResourceHub";
import { ShareButtons } from "@/components/ShareButtons";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { TocList } from "@/components/TableOfContents";
import { VideoEmbed } from "@/components/VideoEmbed";
import {
  contentStats,
  excerptFromText,
  extractFaq,
  extractHeadings,
  metaDescription,
} from "@/lib/blog";
import { SITE_NAME } from "@/lib/config";
import { getAllPublishedPosts, getVideoBySlug, toBlogCardData } from "@/lib/data";
import { getAutoThumbnail, getExternalWatchUrl } from "@/lib/embedParser";
import { cn, formatDate } from "@/lib/format";
import { absoluteUrl, faqJsonLd, postJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

function ogImageFor(post: { thumbnail_url: string | null; video_url: string }): string | null {
  return post.thumbnail_url || getAutoThumbnail(post.video_url);
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getVideoBySlug(slug);
  if (!post) {
    return { title: "Guide not found", robots: { index: false, follow: true } };
  }

  const description = metaDescription(post.excerpt, post.blog_content, 158);
  const canonical = `/blog/${post.slug}`;
  const image = ogImageFor(post);
  const images = image
    ? [{ url: image, alt: post.title }]
    : [{ url: "/og.png", width: 1200, height: 630, alt: `${post.title} — ${SITE_NAME}` }];

  return {
    title: post.title,
    description,
    keywords: [
      post.title,
      post.channel.name,
      post.channel.handle,
      post.channel.platform === "insta" ? "Instagram reel guide" : "YouTube video guide",
      "creator guide",
      "step-by-step tutorial",
    ],
    authors: [{ name: post.channel.name, url: `/channel/${post.channel.slug}` }],
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: SITE_NAME,
      title: post.title,
      description,
      publishedTime: post.created_at,
      modifiedTime: post.created_at,
      authors: [post.channel.name],
      section: "Creator Guides",
      tags: [post.channel.platform === "insta" ? "Instagram" : "YouTube", post.channel.name, "Creator guide"],
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [image || "/og.png"],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getVideoBySlug(slug);
  if (!post) notFound();

  const allPosts = await getAllPublishedPosts();
  const channel = post.channel;
  const isInsta = channel.platform === "insta";
  const platformName = isInsta ? "Instagram" : "YouTube";

  const stats = contentStats(post.blog_content);
  const headings = extractHeadings(post.blog_content);
  const faq = extractFaq(post.blog_content);
  const intro = post.excerpt?.trim() || excerptFromText(post.blog_content, 230);
  const postUrl = absoluteUrl(`/blog/${post.slug}`);
  const externalUrl = getExternalWatchUrl(post.video_url, post.embed_type);

  const structuredData: Record<string, unknown>[] = [...postJsonLd(post)];
  const faqLd = faqJsonLd(faq);
  if (faqLd) structuredData.push(faqLd);

  const related = allPosts
    .filter((item) => item.id !== post.id)
    .sort((a, b) => {
      const sameA = a.channel.id === channel.id ? 1 : 0;
      const sameB = b.channel.id === channel.id ? 1 : 0;
      if (sameA !== sameB) return sameB - sameA;
      return b.created_at.localeCompare(a.created_at);
    })
    .slice(0, 3)
    .map(toBlogCardData);

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={structuredData} />
      <SiteHeader />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-6 pt-5 sm:px-6 sm:pt-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wide">
          <Link href="/" className="brut-pill bg-paper transition-colors hover:bg-sun">
            Home
          </Link>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <Link href="/blog" className="brut-pill bg-paper transition-colors hover:bg-sun">
            Blog
          </Link>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <span className="brut-pill max-w-[210px] truncate bg-sky sm:max-w-md" aria-current="page">
            {post.title}
          </span>
        </nav>

        {/* Hero: video + title/meta/first-screen navigation */}
        <header className="brut-card-lg mt-4 overflow-hidden">
          <div
            className="flex items-center justify-between gap-2 border-b-brut border-ink px-4 py-2.5 sm:px-5"
            style={{ backgroundColor: channel.accent_color }}
          >
            <p className="flex min-w-0 items-center gap-2 text-[11px] font-black uppercase tracking-wide sm:text-xs">
              <PlatformIcon platform={channel.platform} className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Blog guide · {platformName} · {formatDate(post.created_at)}
              </span>
            </p>
            <span className="hidden shrink-0 items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-widest text-ink/60 sm:flex">
              <span className="window-dot bg-paper" />
              <span className="window-dot bg-paper" />
              <span className="window-dot bg-paper" />
            </span>
          </div>

          <div
            className={cn(
              "grid gap-5 p-3.5 sm:gap-6 sm:p-6",
              isInsta
                ? "lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:items-stretch"
                : "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start",
            )}
          >
            {/* Video panel */}
            <div className="min-w-0">
              <div
                className={cn(
                  "flex h-full flex-col justify-center rounded-2xl border-brut border-ink bg-ink p-2.5 shadow-brut sm:p-3.5",
                )}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                  <span className="flex items-center gap-1.5">
                    <span className="window-dot bg-coral" />
                    <span className="window-dot bg-sun" />
                    <span className="window-dot bg-lime" />
                    <span className="ml-1.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-paper/70">
                      Watch the video
                    </span>
                  </span>
                  {externalUrl ? (
                    <a
                      href={externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-mono-code text-[10px] font-black uppercase tracking-wide text-lime hover:underline"
                    >
                      Open on {platformName} ↗
                    </a>
                  ) : null}
                </div>
                <VideoEmbed videoUrl={post.video_url} embedType={post.embed_type} title={post.title} />
              </div>
            </div>

            {/* Title + meta */}
            <div className="flex min-w-0 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <Link href={`/channel/${channel.slug}`} className="group inline-flex min-w-0 items-center gap-2.5">
                  <ChannelAvatar
                    name={channel.name}
                    avatarUrl={channel.avatar_url}
                    accent={channel.accent_color}
                    size="md"
                    className="border-[2.5px]"
                  />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <PlatformPill platform={channel.platform} />
                      <VerifiedSeal />
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                      <span className="truncate text-sm font-black leading-none group-hover:underline group-hover:decoration-2 group-hover:underline-offset-2">
                        {channel.name}
                      </span>
                      <span className="font-mono-code text-xs font-bold text-ink/55">{channel.handle}</span>
                    </span>
                  </span>
                </Link>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="brut-pill bg-paper">{stats.minutes} min read</span>
                  <span className="brut-pill bg-paper">{stats.words} words</span>
                </div>
              </div>

              <h1 className="mt-4 text-[27px] font-black leading-[0.99] tracking-[-0.04em] min-[380px]:text-[31px] sm:text-[40px] lg:text-[42px]">
                {post.title}
              </h1>

              {intro ? (
                <p className="mt-3.5 max-w-2xl text-[15px] font-medium leading-relaxed text-ink/75 sm:text-base">
                  {intro}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="brut-pill bg-sun">{formatDate(post.created_at)}</span>
                <span className="brut-pill bg-paper">
                  {post.resources.length} {post.resources.length === 1 ? "resource" : "resources"} attached
                </span>
                <ResourceBadges resources={post.resources} />
              </div>

              <div className="mt-4 flex flex-col gap-2.5 min-[420px]:flex-row min-[420px]:flex-wrap">
                <a href="#resources" className="brut-btn bg-lime px-5 py-3 text-sm">
                  <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  Get the resources
                </a>
                <Link href="/tools/video-downloader" className="brut-btn bg-paper px-4 py-3 text-sm">
                  <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  Save video offline
                </Link>
              </div>

              {headings.length > 0 ? (
                <div className="mt-5 rounded-2xl border-brut border-ink bg-white p-3.5 shadow-brut-sm sm:p-4">
                  <p className="flex items-center gap-2 font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/55">
                    <BookOpenText className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    In this guide · {headings.length} {headings.length === 1 ? "section" : "sections"}
                  </p>
                  <details className="group mt-2.5 lg:hidden">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg border-2 border-ink bg-paper px-3 py-2 text-xs font-black uppercase tracking-wide">
                      <span className="truncate">
                        {headings[0].text} + {Math.max(0, headings.length - 1)} more
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <TocList headings={headings} className="thin-scrollbar mt-2 max-h-[260px] overflow-y-auto pr-1" />
                  </details>
                  <TocList headings={headings} className="thin-scrollbar mt-2 hidden max-h-[190px] overflow-y-auto pr-1 lg:block" />
                </div>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="font-mono-code text-[10px] font-black uppercase tracking-[0.14em] text-ink/50">Share</span>
                <ShareButtons url={postUrl} title={post.title} />
              </div>
            </div>
          </div>
        </header>

        {/* Article + resource sidebar */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <article className="brut-card min-w-0 overflow-hidden" aria-labelledby="guide-body-heading">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-brut border-ink bg-paper px-4 py-3 sm:px-6">
              <p className="flex items-center gap-2 font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/60">
                <span className="window-dot bg-lime" />
                The full guide
              </p>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/50">
                {stats.words} words · {stats.minutes} min read
              </p>
            </div>

            <h2 id="guide-body-heading" className="sr-only">
              {post.title} — full guide
            </h2>
            <div className="p-4 sm:p-7 lg:p-9">
              <MarkdownLite content={post.blog_content} article />
            </div>

            <footer className="border-t-brut border-ink bg-white/70 p-4 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.14em] text-ink/50">Based on the original video</p>
                  <p className="mt-1 text-sm font-extrabold leading-snug">
                    “{post.title}” by {channel.name} on {platformName}
                  </p>
                </div>
                <a
                  href={channel.profile_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brut-btn brut-btn-sm shrink-0 bg-coral"
                >
                  Visit {channel.handle}
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                </a>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-ink/15 pt-4">
                <span className="text-[11px] font-black uppercase tracking-wide text-ink/55">Found this useful? Share it</span>
                <ShareButtons url={postUrl} title={post.title} />
              </div>

              <p className="mt-4 flex items-start gap-2 text-[11px] font-semibold leading-relaxed text-ink/55">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                <span>
                  Guide written and published by {SITE_NAME}. The video, visuals and trademarks belong to {channel.name}
                  and the respective platform. Spotted a mistake or a broken link?{" "}
                  <Link href="/contact" className="underline decoration-2 underline-offset-2">
                    Tell us here
                  </Link>
                  .
                </span>
              </p>
            </footer>
          </article>

          <aside
            className="thin-scrollbar flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pb-1 lg:pr-1.5"
            aria-label="Resources and creator links"
          >
            <ResourceHub resources={post.resources} />

            <section className="brut-card overflow-hidden" aria-label={`About ${channel.name}`}>
              <div
                className="border-b-brut border-ink px-4 py-2.5"
                style={{ backgroundColor: channel.accent_color }}
              >
                <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.14em]">Creator</p>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <ChannelAvatar
                    name={channel.name}
                    avatarUrl={channel.avatar_url}
                    accent={channel.accent_color}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-black leading-tight tracking-tight">{channel.name}</p>
                    <p className="font-mono-code text-xs font-bold text-ink/60">{channel.handle}</p>
                  </div>
                  <PlatformPill platform={channel.platform} />
                </div>
                <p className="mt-3 text-sm font-medium leading-snug text-ink/75">{channel.bio}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={channel.profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brut-btn brut-btn-sm w-full bg-coral px-3 py-2 text-[11px]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    Follow on {platformName}
                  </a>
                  <Link href={`/channel/${channel.slug}`} className="brut-btn brut-btn-sm w-full bg-paper px-3 py-2 text-[11px]">
                    All guides by {channel.name}
                  </Link>
                </div>
              </div>
            </section>

            <section className="brut-card overflow-hidden bg-ink text-paper" aria-label="Video downloader tool">
              <div className="p-4">
                <span className="brut-pill bg-lime text-ink">Free tool</span>
                <p className="mt-2.5 text-base font-black uppercase leading-tight tracking-tight">
                  Want this video offline?
                </p>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-paper/70">
                  Paste the link into our downloader to save the MP4 and the original thumbnail.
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

        {/* Related guides */}
        {related.length > 0 ? (
          <section className="mt-12" aria-labelledby="related-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">
                  Keep reading
                </p>
                <h2
                  id="related-heading"
                  className="mt-1 text-2xl font-black uppercase leading-none tracking-[-0.035em] sm:text-3xl"
                >
                  More Guides
                </h2>
              </div>
              <Link href="/blog" className="brut-btn brut-btn-sm bg-paper px-3.5 py-2 text-[11px]">
                View all guides →
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {related.map((item) => (
                <BlogCard key={item.id} post={item} />
              ))}
            </div>
          </section>
        ) : (
          <section className="brut-card mt-12 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="text-lg font-black uppercase leading-tight tracking-tight">More guides are on the way</p>
              <p className="mt-1 text-sm font-medium text-ink/70">
                Browse every creator channel or check the blog for the next breakdown.
              </p>
            </div>
            <Link href="/blog" className="brut-btn shrink-0 bg-sun px-5 py-2.5 text-sm">
              Open the blog
            </Link>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
