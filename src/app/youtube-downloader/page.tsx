import type { Metadata } from "next";
import { DownloaderTool } from "@/components/DownloaderTool";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { SITE_NAME, getSiteUrl } from "@/lib/config";
import { getAllChannelsWithVideos } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "YouTube Video Downloader with Tags & Thumbnail",
    description:
      "Free YouTube Video Downloader with Tags & Thumbnail by Play To Course. Extract HD JPG thumbnails (maxresdefault), video titles, full descriptions, SEO tags, and MP4 downloads for YouTube videos and Shorts.",
    keywords: [
      "Play To Course",
      "YouTube Video Downloader with Tags & Thumbnail",
      "YouTube Title Description Tag Extractor",
      "YouTube HD thumbnail downloader",
      "YouTube Shorts downloader",
      "YouTube SEO tags extractor",
    ],
    alternates: { canonical: "/youtube-downloader" },
    openGraph: {
      title: `YouTube Video Downloader with Tags & Thumbnail · ${SITE_NAME}`,
      description:
        "Download HD YouTube thumbnails, extract video titles, full descriptions & SEO tags in one click — no login required.",
      url: "/youtube-downloader",
      type: "website",
    },
  };
}

const FAQS = [
  {
    q: "How do I download a YouTube HD thumbnail?",
    a: "Paste any public YouTube video or Shorts URL above and click GET VIDEO & DATA. Select Max Resolution (HD) and press DOWNLOAD THUMBNAIL (HD JPG) to save it directly.",
  },
  {
    q: "Does this extract YouTube title, description, and SEO tags?",
    a: "Yes. Play To Course reads public YouTube metadata so you can inspect and copy the exact video title, full description, and keyword tags in one click.",
  },
  {
    q: "Does it support YouTube Shorts links?",
    a: "Yes — regular watch links, youtu.be short links, and youtube.com/shorts/ URLs are all supported.",
  },
  {
    q: "When are MP4 video download buttons shown?",
    a: "Whenever the server has an active media extraction backend (EXTRACTOR_API_URL, COBALT_API_URL, or RAPIDAPI_KEY) configured, available MP4 quality options appear automatically alongside the thumbnail.",
  },
];

export default async function YouTubeDownloaderPage() {
  const channels = await getAllChannelsWithVideos();
  const instaCount = channels.filter((c) => c.platform === "insta").length;
  const youtubeCount = channels.filter((c) => c.platform === "youtube").length;
  const siteUrl = getSiteUrl();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: `${SITE_NAME} YouTube Video Downloader with Tags & Thumbnail`,
      url: `${siteUrl}/youtube-downloader`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description:
        "YouTube Title Description Tag Extractor and HD thumbnail downloader by Play To Course.",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activeTab="youtube-downloader" instaCount={instaCount} youtubeCount={youtubeCount} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />

        <section className="mx-auto max-w-3xl text-center">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="brut-pill bg-sun shadow-brut-sm">Free SEO Tool</span>
            <Sticker color="#B8F836" rotate={4} className="min-h-[42px] px-5 text-[10px]">
              HD JPG + TAGS
            </Sticker>
          </div>
          <h1 className="mt-4 text-3xl font-black uppercase leading-[1.03] tracking-[-0.04em] sm:text-5xl">
            YouTube Video, Thumbnail &amp; Tag Downloader
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-medium leading-relaxed text-ink/75 sm:text-base">
            Paste any public YouTube video or Shorts URL to preview and download HD thumbnails, copy the exact video
            title, full description, and SEO keyword tags, plus MP4 streams when available.
          </p>
        </section>

        <div className="mt-8">
          <DownloaderTool mode="youtube" />
        </div>

        <section className="mx-auto mt-14 max-w-4xl" aria-labelledby="yt-how-heading">
          <h2 id="yt-how-heading" className="text-2xl font-black uppercase tracking-tight">
            How It Works
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { n: "01", title: "Paste Link", body: "Copy any youtube.com/watch, youtu.be, or youtube.com/shorts URL.", bg: "bg-sun" },
              { n: "02", title: "Extract Metadata", body: "We fetch HD thumbnails, title, description, tags, and MP4 streams when enabled.", bg: "bg-lime" },
              { n: "03", title: "Copy or Download", body: "Save the HD JPG thumbnail or copy title, description, and all tags in 1 click.", bg: "bg-sky" },
            ].map((step) => (
              <div key={step.n} className="brut-card p-5">
                <span className={`brut-pill ${step.bg}`}>{step.n}</span>
                <h3 className="mt-3 text-lg font-black uppercase">{step.title}</h3>
                <p className="mt-1.5 text-sm font-medium text-ink/75">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-4xl" aria-labelledby="yt-faq-heading">
          <h2 id="yt-faq-heading" className="text-2xl font-black uppercase tracking-tight">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 grid gap-3">
            {FAQS.map((item) => (
              <article key={item.q} className="brut-card p-4 sm:p-5">
                <h3 className="text-base font-black leading-snug">{item.q}</h3>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink/75">{item.a}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
