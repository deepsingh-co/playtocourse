import { isSupabaseConfigured } from "@/lib/config";
import { readMockDb } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCachedYouTubeVideosForChannel } from "@/lib/youtubeSync";
import type {
  Channel,
  ChannelWithVideos,
  Platform,
  Resource,
  Video,
  VideoDetail,
  VideoWithResources,
} from "@/lib/types";

function assemble(channels: Channel[], videos: Video[], resources: Resource[]): ChannelWithVideos[] {
  const resourcesByVideo = new Map<string, Resource[]>();
  for (const r of resources) {
    const list = resourcesByVideo.get(r.video_id) ?? [];
    list.push(r);
    resourcesByVideo.set(r.video_id, list);
  }
  for (const list of resourcesByVideo.values()) {
    list.sort((a, b) => a.display_order - b.display_order || a.created_at.localeCompare(b.created_at));
  }
  const videosByChannel = new Map<string, VideoWithResources[]>();
  for (const v of videos) {
    const list = videosByChannel.get(v.channel_id) ?? [];
    list.push({ ...v, resources: resourcesByVideo.get(v.id) ?? [] });
    videosByChannel.set(v.channel_id, list);
  }
  for (const list of videosByChannel.values()) {
    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return [...channels]
    .sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name))
    .map((c) => {
      const dbVideos = videosByChannel.get(c.id) ?? [];
      if (dbVideos.length === 0 && c.platform === "youtube") {
        const cached = getCachedYouTubeVideosForChannel(c.id);
        if (cached.length > 0) {
          return { ...c, videos: cached.map((v) => ({ ...v, resources: resourcesByVideo.get(v.id) ?? [] })) };
        }
      }
      return { ...c, videos: dbVideos };
    });
}

async function supabaseData(includeUnpublished = false): Promise<{
  channels: Channel[];
  videos: Video[];
  resources: Resource[];
}> {
  const supabase = await createSupabaseServerClient();
  const [channelsRes, videosRes, resourcesRes] = await Promise.all([
    supabase.from("channels").select("*").order("display_order", { ascending: true }),
    includeUnpublished
      ? supabase.from("videos").select("*").order("created_at", { ascending: false })
      : supabase.from("videos").select("*").eq("is_published", true).order("created_at", { ascending: false }),
    supabase.from("resources").select("*").order("display_order", { ascending: true }),
  ]);

  if (channelsRes.error) throw new Error(`Channels query failed: ${channelsRes.error.message}`);
  if (videosRes.error) throw new Error(`Videos query failed: ${videosRes.error.message}`);
  if (resourcesRes.error) throw new Error(`Resources query failed: ${resourcesRes.error.message}`);

  const channels = (channelsRes.data ?? []) as unknown as Channel[];
  const videos = (videosRes.data ?? []) as unknown as Video[];
  const allResources = (resourcesRes.data ?? []) as unknown as Resource[];
  const videoIds = new Set(videos.map((v) => v.id));
  // RLS protects resources of unpublished videos for public visitors; filter defensively anyway.
  const resources = allResources.filter((r) => videoIds.has(r.video_id));
  return { channels, videos, resources };
}

export async function getAllChannelsWithVideos(options?: { includeUnpublished?: boolean }): Promise<ChannelWithVideos[]> {
  const includeUnpublished = options?.includeUnpublished ?? false;
  if (!isSupabaseConfigured()) {
    const db = readMockDb();
    const videos = includeUnpublished ? db.videos : db.videos.filter((v) => v.is_published);
    return assemble(db.channels, videos, db.resources);
  }
  const data = await supabaseData(includeUnpublished);
  return assemble(data.channels, data.videos, data.resources);
}

export async function getChannelsByPlatform(platform: Platform): Promise<ChannelWithVideos[]> {
  const all = await getAllChannelsWithVideos();
  return all.filter((c) => c.platform === platform);
}

export async function getChannelBySlug(slug: string): Promise<ChannelWithVideos | null> {
  const all = await getAllChannelsWithVideos();
  const target = decodeURIComponent(slug || "").trim().toLowerCase();
  const normalized = target.replace(/^@/, "").replace(/[_-]+/g, "");
  return (
    all.find((c) => c.slug.toLowerCase() === target) ??
    all.find((c) => c.handle.replace(/^@/, "").toLowerCase() === target.replace(/^@/, "")) ??
    all.find((c) => c.slug.replace(/[_-]+/g, "").toLowerCase() === normalized) ??
    null
  );
}

export async function getVideoBySlug(slug: string): Promise<VideoDetail | null> {
  const all = await getAllChannelsWithVideos();
  for (const channel of all) {
    const video = channel.videos.find((v) => v.slug === slug);
    if (video) return { ...video, channel };
  }
  return null;
}

export async function getAllVideosForAdmin(): Promise<
  (VideoWithResources & { channel: Channel })[]
> {
  const all = await getAllChannelsWithVideos({ includeUnpublished: true });
  return all.flatMap((channel) =>
    channel.videos.map((video) => ({ ...video, channel })),
  );
}

export async function getVideoByIdForAdmin(id: string): Promise<(VideoWithResources & { channel: Channel }) | null> {
  const all = await getAllVideosForAdmin();
  return all.find((v) => v.id === id) ?? null;
}

export interface DashboardStats {
  channels: number;
  posts: number;
  totalResources: number;
  clicks: number;
  activeSkills: number;
  videos: (VideoWithResources & { channel: Channel })[];
}

export async function getDashboardData(): Promise<DashboardStats> {
  const videos = await getAllVideosForAdmin();
  const channels = new Set(videos.map((v) => v.channel.id));
  const allChannels = await getAllChannelsWithVideos({ includeUnpublished: true });
  const totalResources = videos.reduce((sum, v) => sum + v.resources.length, 0);
  const clicks = videos.reduce((sum, v) => sum + v.resources.reduce((s, r) => s + (r.click_count || 0), 0), 0);
  const activeSkills = videos.reduce((sum, v) => sum + v.resources.filter((r) => r.type === "skill").length, 0);
  return {
    channels: Math.max(allChannels.length, channels.size),
    posts: videos.length,
    totalResources,
    clicks,
    activeSkills,
    videos: [...videos].sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

export async function getAllSlugs(): Promise<{ channels: string[]; videos: string[] }> {
  const all = await getAllChannelsWithVideos();
  return {
    channels: all.map((c) => c.slug),
    videos: all.flatMap((c) => c.videos.map((v) => v.slug)),
  };
}
