import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpenText,
  ChevronDown,
  CircleCheck,
  Download,
  Film,
  Image as ImageIcon,
  Link2,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { VideoDownloader } from "@/components/VideoDownloader";
import { SITE_NAME, getSiteUrl } from "@/lib/config";
import { parseVideoUrl } from "@/lib/embedParser";
import { absoluteUrl, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

const PAGE_TITLE = "Video Downloader — Download YouTube & Instagram Videos + Thumbnails";
const PAGE_DESCRIPTION =
  "Free YouTube and Instagram video downloader with thumbnail download. Paste a public video, Short or reel link to save the MP4 and the original thumbnail in every size — no app, no login.";

export const metadata: Metadata = {
  title: "Video Downloader — YouTube & Instagram Video + Thumbnail",
  description: PAGE_DESCRIPTION,
  keywords: [
    "video downloader",
    "YouTube video downloader",
    "YouTube thumbnail downloader",
    "Instagram reel downloader",
    "Instagram video download",
    "download Instagram thumbnail",
    "download YouTube video MP4",
    "free video downloader online",
  ],
  alternates: { canonical: "/tools/video-downloader" },
  openGraph: {
    type: "website",
    url: "/tools/video-downloader",
    siteName: SITE_NAME,
    title: `${PAGE_TITLE} | ${SITE_NAME}`,
    description: PAGE_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${SITE_NAME} — Video & Thumbnail Downloader` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PAGE_TITLE} | ${SITE_NAME}`,
    description: PAGE_DESCRIPTION,
    images: ["/og.png"],
  },
};

const STEPS = [
  {
    icon: Link2,
    title: "Paste the video link",
    desc: "Copy a public YouTube video, Short or Instagram reel/post URL and paste it into the box above.",
    bg: "bg-sun",
  },
  {
    icon: Zap,
    title: "We read the formats",
    desc: "The downloader lists every MP4 quality available plus each thumbnail size — no app install needed.",
    bg: "bg-sky",
  },
  {
    icon: Film,
    title: "Download the MP4",
    desc: "Pick a quality and the video saves straight to your device. HD 720p/1080p is merged on the fly when supported.",
    bg: "bg-lime",
  },
  {
    icon: ImageIcon,
    title: "Grab the thumbnail",
    desc: "Choose HD, SD or HQ and download the original thumbnail image as a separate JPG/PNG file.",
    bg: "bg-lav",
  },
];

const FAQS = [
  {
    question: "Which websites does this video downloader support?",
    answer:
      "It supports public YouTube videos (including YouTube Shorts) and public Instagram reels and video posts. Just paste a youtube.com, youtu.be, youtube.com/shorts, instagram.com/reel or instagram.com/p link.",
  },
  {
    question: "Can I download the video thumbnail too?",
    answer:
      "Yes. After the link is resolved, the downloader shows every available thumbnail size (for example HD 1280×720, SD 640×480 and HQ 480×360 on YouTube). Click Download next to any size to save the image as a JPG or PNG file.",
  },
  {
    question: "What video quality can I download?",
    answer:
      "YouTube videos usually offer a ready-made 360p MP4 that downloads instantly, plus HD 720p and 1080p MP4 options where the high-resolution video and audio streams are merged on the fly (this requires ffmpeg on the server). Available formats are always listed before you click.",
  },
  {
    question: "Why does an Instagram link sometimes fail to load?",
    answer:
      "Instagram blocks anonymous downloads from most servers, so Instagram reels and posts need yt-dlp and a server-side cookies file to resolve. If Instagram refuses the request, the tool shows a clear message instead of guessing. YouTube links do not need cookies.",
  },
  {
    question: "Is this video downloader free and do I need an account?",
    answer:
      "It is completely free and no login or app install is required. There are no watermarks added by us — you receive the original file. Download links are signed and expire after 30 minutes, so paste the link again if a download stops working.",
  },
  {
    question: "Is it legal to download YouTube or Instagram videos?",
    answer:
      "Only download videos that you own, that are licensed for reuse, or that you have explicit permission to download. Videos, thumbnails and trademarks belong to their creators. Do not re-upload or redistribute someone else's content, and always respect the platform's terms of service and local copyright law.",
  },
  {
    question: "Why do HD downloads say “merged on the fly”?",
    answer:
      "YouTube stores 720p and higher resolutions as separate video-only and audio-only streams. To give you one playable MP4, the downloader combines both streams while you download. Keep the browser tab open until the file save starts finishing, and use a player like VLC or Chrome for the best compatibility.",
  },
];

export default async function VideoDownloaderPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawUrl = Array.isArray(params.url) ? params.url[0] : params.url;
  const parsed = typeof rawUrl === "string" && rawUrl.length <= 600 ? parseVideoUrl(rawUrl) : null;
  const initialUrl = parsed && parsed.embedType !== "none" && !parsed.error ? rawUrl : "";

  const base = getSiteUrl();
  const jsonLd: Record<string, unknown>[] = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Tools", path: "/tools/video-downloader" },
      { name: "Video Downloader", path: "/tools/video-downloader" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: `${SITE_NAME} Video Downloader`,
      url: absoluteUrl("/tools/video-downloader"),
      description: PAGE_DESCRIPTION,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      inLanguage: "en",
      isPartOf: { "@id": `${base}/#website` },
      featureList: [
        "Download YouTube videos as MP4",
        "Download YouTube Shorts",
        "Download Instagram reels and video posts",
        "Download video thumbnails in HD, SD and HQ",
        "No app install, no login",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: "How to download a YouTube or Instagram video with its thumbnail",
      description: PAGE_DESCRIPTION,
      totalTime: "PT1M",
      tool: [{ "@type": "HowToTool", name: "Web browser" }],
      step: STEPS.map((step, index) => ({
        "@type": "HowToStep",
        position: index + 1,
        name: step.title,
        text: step.desc,
      })),
    },
  ];
  const faqLd = faqJsonLd(FAQS);
  if (faqLd) jsonLd.push(faqLd);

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
          <span className="brut-pill bg-paper">Tools</span>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <span className="brut-pill bg-sky" aria-current="page">
            Video Downloader
          </span>
        </nav>

        {/* Hero */}
        <header className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="brut-pill bg-lime">Free tool</span>
              <span className="brut-pill bg-paper">No login</span>
              <span className="brut-pill bg-paper">Video + thumbnail</span>
            </div>
            <h1 className="mt-4 text-[32px] font-black leading-[0.96] tracking-[-0.045em] min-[380px]:text-[36px] sm:text-5xl lg:text-[56px]">
              Video Downloader
              <br />
              <span className="relative inline-block">
                <span className="relative z-10">for YouTube &amp; Instagram.</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-sm bg-sun sm:h-4" aria-hidden="true" />
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm font-medium leading-relaxed text-ink/75 sm:text-base">
              Paste any public YouTube video, Short, or Instagram reel link to download the video as MP4 — plus the
              original thumbnail in HD, SD and HQ. No app install, no account, no watermarks from us.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="#downloader" className="brut-btn bg-lime px-5 py-2.5 text-sm">
                <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Start downloading
              </a>
              <a href="#thumbnail" className="brut-btn bg-paper px-5 py-2.5 text-sm">
                <ImageIcon className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Thumbnail downloader
              </a>
            </div>
          </div>

          <div className="relative rounded-2xl border-brut border-ink bg-ink p-4 text-paper shadow-brut sm:p-5">
            <p className="flex items-center gap-2 font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-paper/60">
              <span className="window-dot bg-coral" />
              <span className="window-dot bg-sun" />
              <span className="window-dot bg-lime" />
              what you get
            </p>
            <ul className="mt-3 space-y-2.5 text-sm font-bold">
              {[
                "MP4 video in every quality the platform offers",
                "360p instant download on YouTube — no extra setup",
                "720p / 1080p HD merged on the fly when available",
                "Thumbnail images in HD, SD and HQ sizes",
                "Signed download links that expire after 30 minutes",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-lime" strokeWidth={3} aria-hidden="true" />
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
            <Sticker
              color="#B8F836"
              rotate={6}
              className="absolute -right-2 -top-5 z-10 hidden min-h-[40px] px-4 text-[9px] text-ink sm:inline-flex"
            >
              100% FREE
            </Sticker>
          </div>
        </header>

        {/* Tool */}
        <section id="downloader" className="mt-8 scroll-mt-24" aria-label="Video downloader tool">
          <VideoDownloader initialUrl={initialUrl} />
        </section>

        {/* How it works */}
        <section className="mt-14" aria-labelledby="how-it-works-heading">
          <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">Simple as 1-2-3-4</p>
          <h2 id="how-it-works-heading" className="mt-1 text-2xl font-black uppercase leading-none tracking-[-0.035em] sm:text-3xl">
            How the downloader works
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="brut-card flex flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-xl border-brut border-ink ${step.bg} shadow-brut-sm`}>
                      <Icon className="h-5 w-5" strokeWidth={2.7} aria-hidden="true" />
                    </span>
                    <span className="font-mono-code text-3xl font-black leading-none text-ink/15">0{index + 1}</span>
                  </div>
                  <h3 className="mt-3.5 text-base font-black uppercase leading-tight tracking-tight">{step.title}</h3>
                  <p className="mt-1.5 text-sm font-medium leading-snug text-ink/70">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Info panels */}
        <section className="mt-12 grid gap-5 lg:grid-cols-2" aria-label="Supported platforms and tips">
          <div className="brut-card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b-brut border-ink bg-sky px-4 py-2.5">
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide">
                <Film className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                YouTube downloader
              </h2>
              <span className="brut-pill bg-paper px-2.5 py-0.5 text-[9px]">Videos · Shorts</span>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-sm font-medium leading-relaxed text-ink/75">
                Paste a link like <span className="font-mono-code text-xs font-bold">youtube.com/watch?v=…</span>,{" "}
                <span className="font-mono-code text-xs font-bold">youtu.be/…</span> or{" "}
                <span className="font-mono-code text-xs font-bold">youtube.com/shorts/…</span>. The downloader reads the
                public video page, lists every MP4 option and lets you save the video and its thumbnail separately.
              </p>
              <ul className="mt-3 space-y-2 text-sm font-semibold text-ink/80">
                {[
                  "Ready-made 360p MP4 with audio — downloads instantly",
                  "HD 720p / 1080p MP4 when ffmpeg merging is available on the server",
                  "Thumbnails in HD (1280×720), SD (640×480), HQ (480×360) and MQ (320×180)",
                  "Works for public videos — private, members-only and age-restricted videos are not supported",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink/60" strokeWidth={3} aria-hidden="true" />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="brut-card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b-brut border-ink bg-coral px-4 py-2.5">
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide">
                <ImageIcon className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                Instagram downloader
              </h2>
              <span className="brut-pill bg-paper px-2.5 py-0.5 text-[9px]">Reels · Video posts</span>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-sm font-medium leading-relaxed text-ink/75">
                Paste a public reel or video post link like{" "}
                <span className="font-mono-code text-xs font-bold">instagram.com/reel/…</span> or{" "}
                <span className="font-mono-code text-xs font-bold">instagram.com/p/…</span>. Instagram locks its media
                behind a login wall, so this server uses yt-dlp (with an optional cookies file) to read the post and
                return the original MP4 and cover image.
              </p>
              <ul className="mt-3 space-y-2 text-sm font-semibold text-ink/80">
                {[
                  "Public reels and video posts — photo-only carousels have no video to save",
                  "Original MP4 quality as published by the creator",
                  "Cover image / thumbnail saved as a separate image file",
                  "If Instagram refuses the request, the tool tells you clearly instead of failing silently",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink/60" strokeWidth={3} aria-hidden="true" />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="mt-8" aria-labelledby="disclaimer-heading">
          <div className="brut-card flex flex-col gap-3 overflow-hidden bg-sun p-4 sm:flex-row sm:items-start sm:p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-brut border-ink bg-paper shadow-brut-sm">
              <ShieldAlert className="h-5 w-5" strokeWidth={2.7} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="disclaimer-heading" className="text-base font-black uppercase tracking-tight sm:text-lg">
                Please download responsibly
              </h2>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink/80">
                This tool is meant for creators saving their own uploads, students archiving permitted educational
                content and anyone with explicit permission from the rights holder. Videos, thumbnails, music and
                trademarks belong to their respective creators and platforms. Do not download private, paid or
                copyrighted content you do not have rights to, do not re-upload someone else&apos;s video as your own,
                and always follow YouTube&apos;s and Instagram&apos;s terms of service and your local copyright law.{" "}
                {SITE_NAME} is not affiliated with YouTube, Google or Instagram and does not host any downloaded media —
                files are streamed directly from the platform to your device.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-12" aria-labelledby="faq-heading">
          <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">Questions</p>
          <h2 id="faq-heading" className="mt-1 text-2xl font-black uppercase leading-none tracking-[-0.035em] sm:text-3xl">
            Video Downloader FAQ
          </h2>
          <div className="mt-5 flex flex-col gap-3">
            {FAQS.map((faq, index) => (
              <details
                key={faq.question}
                className="brut-card group overflow-hidden open:shadow-brut"
                open={index === 0 ? undefined : undefined}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-black leading-snug tracking-tight sm:text-base [&::-webkit-details-marker]:hidden">
                  <span>{faq.question}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-sun shadow-brut-sm">
                    <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" strokeWidth={3} aria-hidden="true" />
                  </span>
                </summary>
                <p className="border-t-2 border-dashed border-ink/15 px-4 py-3.5 text-sm font-medium leading-relaxed text-ink/75">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Related CTA */}
        <section className="mt-12" aria-labelledby="dl-blog-cta-heading">
          <div className="brut-card-lg overflow-hidden bg-ink p-5 text-paper sm:p-7">
            <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <span className="brut-pill bg-lime text-ink">More than a download</span>
                <h2 id="dl-blog-cta-heading" className="mt-3 text-2xl font-black uppercase leading-[1.02] tracking-tight sm:text-3xl">
                  Watch the video. Read the guide. Grab the resources.
                </h2>
                <p className="mt-2.5 max-w-xl text-sm font-medium leading-relaxed text-paper/75">
                  Play To Course turns real Instagram and YouTube creator videos into in-depth blog guides with prompts,
                  PDFs, images, links and downloadable skills attached.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row md:flex-col">
                <Link href="/blog" className="brut-btn bg-lime px-5 py-3 text-sm text-ink">
                  <BookOpenText className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  Read the blog
                </Link>
                <Link href="/" className="brut-btn bg-paper px-5 py-3 text-sm">
                  Browse creators
                </Link>
              </div>
            </div>
          </div>
        </section>

        <p className="mt-8 flex items-start gap-2 font-mono-code text-[10px] font-bold uppercase leading-relaxed tracking-[0.12em] text-ink/40">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.8} aria-hidden="true" />
          No files are stored on our servers · Downloads stream directly from the platform CDN · Links expire after 30
          minutes
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
