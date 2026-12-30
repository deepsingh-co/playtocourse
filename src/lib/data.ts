import { contentStats, excerptFromText } from "@/lib/blog";
import { isSupabaseConfigured } from "@/lib/config";
import { readMockDb } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  BlogCardData,
  Channel,
  ChannelWithVideos,
  ContactMessage,
  Platform,
  Resource,
  Video,
  VideoDetail,
  VideoWithResources,
} from "@/lib/types";

export type PostWithChannel = VideoWithResources & { channel: Channel };

/** Reduce a full post to the plain, serialisable shape used by cards and listings. */
export function toBlogCardData(post: PostWithChannel): BlogCardData {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt?.trim() || excerptFromText(post.blog_content, 140),
    thumbnail_url: post.thumbnail_url,
    video_url: post.video_url,
    embed_type: post.embed_type,
    created_at: post.created_at,
    readMinutes: contentStats(post.blog_content).minutes,
    channel: {
      name: post.channel.name,
      handle: post.channel.handle,
      platform: post.channel.platform,
      accent_color: post.channel.accent_color,
      avatar_url: post.channel.avatar_url,
      slug: post.channel.slug,
    },
    resources: post.resources.map((resource) => ({ type: resource.type })),
  };
}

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
    .map((c) => ({ ...c, videos: videosByChannel.get(c.id) ?? [] }));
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
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getVideoBySlug(slug: string): Promise<VideoDetail | null> {
  const all = await getAllChannelsWithVideos();
  for (const channel of all) {
    const video = channel.videos.find((v) => v.slug === slug);
    if (video) return { ...video, channel };
  }
  return null;
}

/** Every published blog post across all channels, newest first. */
export async function getAllPublishedPosts(): Promise<PostWithChannel[]> {
  const all = await getAllChannelsWithVideos();
  return all
    .flatMap((channel) => channel.videos.map((video) => ({ ...video, channel })))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getAllVideosForAdmin(): Promise<PostWithChannel[]> {
  const all = await getAllChannelsWithVideos({ includeUnpublished: true });
  return all.flatMap((channel) => channel.videos.map((video) => ({ ...video, channel })));
}

export async function getVideoByIdForAdmin(id: string): Promise<PostWithChannel | null> {
  const all = await getAllVideosForAdmin();
  return all.find((v) => v.id === id) ?? null;
}

export interface DashboardStats {
  channels: number;
  posts: number;
  clicks: number;
  activeSkills: number;
  unreadMessages: number;
  videos: PostWithChannel[];
}

export async function getDashboardData(): Promise<DashboardStats> {
  const allChannels = await getAllChannelsWithVideos({ includeUnpublished: true });
  const videos = await getAllVideosForAdmin();
  const clicks = videos.reduce((sum, v) => sum + v.resources.reduce((s, r) => s + (r.click_count || 0), 0), 0);
  const activeSkills = videos.reduce((sum, v) => sum + v.resources.filter((r) => r.type === "skill").length, 0);
  let unreadMessages = 0;
  try {
    unreadMessages = await getUnreadMessageCount();
  } catch {
    unreadMessages = 0;
  }
  return {
    channels: allChannels.length,
    posts: videos.length,
    clicks,
    activeSkills,
    unreadMessages,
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

/* ------------------------------ CONTACT INBOX ------------------------------ */

export async function getMessagesForAdmin(): Promise<ContactMessage[]> {
  if (!isSupabaseConfigured()) {
    const db = readMockDb();
    return [...db.messages].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const supabase = await createSupabaseServerClient();
  const res = await supabase
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false });
  if (res.error) throw new Error(`Messages query failed: ${res.error.message}`);
  return (res.data ?? []) as unknown as ContactMessage[];
}

export async function getUnreadMessageCount(): Promise<number> {
  if (!isSupabaseConfigured()) {
    const db = readMockDb();
    return db.messages.filter((m) => !m.is_read).length;
  }
  const supabase = await createSupabaseServerClient();
  const res = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("is_read", false);
  if (res.error) return 0;
  return res.count ?? 0;
}
