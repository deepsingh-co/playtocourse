import type { Metadata } from "next";
import { DownloaderTool } from "@/components/DownloaderTool";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { SITE_NAME, getSiteUrl } from "@/lib/config";
import { getAllChannelsWithVideos } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Instagram Reel Downloader with Caption & Hashtags",
    description:
      "Free Instagram Reel Downloader with Caption & Hashtags by Play To Course. Extract cover thumbnails, captions, hashtags, and MP4 video downloads from public Instagram Reels and posts.",
    keywords: [
      "Play To Course",
      "Instagram Reel Downloader with Caption & Hashtags",
      "Instagram cover thumbnail downloader",
      "Instagram caption extractor",
      "Instagram hashtag extractor",
      "Instagram video downloader",
    ],
    alternates: { canonical: "/insta-downloader" },
    openGraph: {
      title: `Instagram Reel Downloader with Caption & Hashtags · ${SITE_NAME}`,
      description:
        "Preview and download Instagram Reel cover thumbnails, copy captions and extracted hashtags in one click — no login required.",
      url: "/insta-downloader",
      type: "website",
    },
  };
}

const FAQS = [
  {
    q: "How do I extract captions and hashtags from an Instagram Reel?",
    a: "Paste a public instagram.com/reel/... or instagram.com/p/... link into the input box and click GET REEL & DATA. Extracted caption text, hashtag chips, cover thumbnail, and MP4 download controls appear immediately.",
  },
  {
    q: "Can I download the Reel cover thumbnail?",
    a: "Yes — whenever Instagram exposes the public cover image for the post, click Download Thumbnail to save it directly.",
  },
  {
    q: "Why did Instagram block or rate-limit a link?",
    a: "Instagram frequently rate-limits automated requests or hides metadata for private/age-restricted accounts. Retry later, verify the post is public, or connect a backend extractor (EXTRACTOR_API_URL, COBALT_API_URL, or RAPIDAPI_KEY).",
  },
  {
    q: "Is it safe and allowed to download Reels?",
    a: "Only download content that you own or have explicit permission from the creator to reuse. Play To Course does not store downloaded videos.",
  },
];

export default async function InstaDownloaderPage() {
  const channels = await getAllChannelsWithVideos();
  const instaCount = channels.filter((c) => c.platform === "insta").length;
  const youtubeCount = channels.filter((c) => c.platform === "youtube").length;
  const siteUrl = getSiteUrl();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: `${SITE_NAME} Instagram Reel Downloader with Caption & Hashtags`,
      url: `${siteUrl}/insta-downloader`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description:
        "Instagram Reel thumbnail, caption, and hashtag extractor by Play To Course.",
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
      <SiteHeader activeTab="insta-downloader" instaCount={instaCount} youtubeCount={youtubeCount} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />

        <section className="mx-auto max-w-3xl text-center">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="brut-pill bg-sky shadow-brut-sm">Free Creator Tool</span>
            <Sticker color="#FFE14D" rotate={-4} className="min-h-[42px] px-5 text-[10px]">
              REEL + HASHTAGS
            </Sticker>
          </div>
          <h1 className="mt-4 text-3xl font-black uppercase leading-[1.03] tracking-[-0.04em] sm:text-5xl">
            Instagram Reel, Thumbnail &amp; Caption Downloader
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-medium leading-relaxed text-ink/75 sm:text-base">
            Paste any public Instagram Reel or post URL to grab the cover thumbnail, extract captions and hashtags with
            1-click copy, and download MP4 video streams when available.
          </p>
        </section>

        <div className="mt-8">
          <DownloaderTool mode="instagram" />
        </div>

        <section className="mx-auto mt-14 max-w-4xl" aria-labelledby="ig-how-heading">
          <h2 id="ig-how-heading" className="text-2xl font-black uppercase tracking-tight">
            How It Works
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              { n: "01", title: "Paste Reel URL", body: "Drop any public instagram.com/reel/... or /p/... link into the box above.", bg: "bg-sky" },
              { n: "02", title: "Parse Media", body: "We fetch the cover thumbnail, caption, hashtags, and MP4 streams when enabled.", bg: "bg-lav" },
              { n: "03", title: "Save & Copy", body: "Download the cover image or copy captions and hashtag sets in one tap.", bg: "bg-lime" },
            ].map((step) => (
              <div key={step.n} className="brut-card p-5">
                <span className={`brut-pill ${step.bg}`}>{step.n}</span>
                <h3 className="mt-3 text-lg font-black uppercase">{step.title}</h3>
                <p className="mt-1.5 text-sm font-medium text-ink/75">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 max-w-4xl" aria-labelledby="ig-faq-heading">
          <h2 id="ig-faq-heading" className="text-2xl font-black uppercase tracking-tight">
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
