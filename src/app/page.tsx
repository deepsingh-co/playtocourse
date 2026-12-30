import type { Metadata } from "next";
import { HomeExplorer } from "@/components/HomeExplorer";
import { JsonLd } from "@/components/JsonLd";
import { SITE_BRAND_LINE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/config";
import { getAllChannelsWithVideos, getAllPublishedPosts, toBlogCardData } from "@/lib/data";
import { websiteJsonLd } from "@/lib/seo";
import type { Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} — ${SITE_BRAND_LINE}`,
  },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; q?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab: Platform = rawTab === "youtube" ? "youtube" : "insta";
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = typeof rawQuery === "string" ? rawQuery.slice(0, 120) : "";

  const [channels, posts] = await Promise.all([getAllChannelsWithVideos(), getAllPublishedPosts()]);
  const latestPosts = posts.slice(0, 3).map(toBlogCardData);

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <HomeExplorer channels={channels} latestPosts={latestPosts} initialTab={tab} initialQuery={query} />
    </>
  );
}
