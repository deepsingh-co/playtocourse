import type { Metadata } from "next";
import { HomeExplorer } from "@/components/HomeExplorer";
import { getAllChannelsWithVideos } from "@/lib/data";
import type { Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Play To Course — Creator Scripts & Dynamic Skills Hub",
  description:
    "Browse Instagram and YouTube creator channels. Open any video to get the full script, prompts, PDFs, links and downloadable skills in one place.",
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

  const channels = await getAllChannelsWithVideos();

  return <HomeExplorer channels={channels} initialTab={tab} initialQuery={query} />;
}
