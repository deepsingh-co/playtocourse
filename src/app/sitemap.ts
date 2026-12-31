import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config";
import { getAllChannelsWithVideos } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const channels = await getAllChannelsWithVideos();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/?tab=youtube`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/youtube-downloader`, changeFrequency: "weekly", priority: 0.95 },
    { url: `${base}/insta-downloader`, changeFrequency: "weekly", priority: 0.95 },
  ];

  for (const channel of channels) {
    entries.push({
      url: `${base}/channel/${channel.slug}`,
      changeFrequency: "weekly",
      priority: 0.8,
    });
    for (const video of channel.videos) {
      entries.push({
        url: `${base}/video/${video.slug}`,
        lastModified: video.created_at,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
