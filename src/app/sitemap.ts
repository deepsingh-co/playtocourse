import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config";
import { getAllChannelsWithVideos } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const channels = await getAllChannelsWithVideos();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/tools/video-downloader`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  for (const channel of channels) {
    entries.push({
      url: `${base}/channel/${channel.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
    for (const video of channel.videos) {
      entries.push({
        url: `${base}/blog/${video.slug}`,
        lastModified: video.created_at,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
