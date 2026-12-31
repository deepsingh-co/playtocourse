import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/config";
import { parseVideoUrl } from "@/lib/embedParser";
import { slugify } from "@/lib/format";
import { readMockDb, writeMockDb } from "@/lib/mock-store";
import { decodeHtmlEntities, isAllowedProfileUrl } from "@/lib/profileFetcher";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import type { Channel, Video, VideoWithResources } from "@/lib/types";

const FETCH_TIMEOUT_MS = 12_000;
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const channelIdCache = new Map<string, string>();

// Verified UC channel_id fallback used only if YouTube blocks HTML fetch on a cloud IP.
const KNOWN_YOUTUBE_CHANNEL_IDS: Record<string, string> = {
  unseenstorynew: "UCiDE-6e0XtVr80ZBaYuGxyQ",
  kanurols: "UCyIQEDuC7xRWbYgUpQ9Lyxg",
  deeanur: "UCQArKQST0c_O4mQ4_5qxSgQ",
  whatiftooniac: "UCE2M18CrXpCfuWQeYBkcYNg",
};

// In-memory cache of fetched videos so read-only / no-DB deployments still render immediately.
const globalForYtCache = globalThis as typeof globalThis & {
  __ptcYtVideosCache?: Map<string, Video[]>;
  __ptcYtLastPublicSync?: number;
};

function getMemoryCache(): Map<string, Video[]> {
  if (!globalForYtCache.__ptcYtVideosCache) {
    globalForYtCache.__ptcYtVideosCache = new Map();
  }
  return globalForYtCache.__ptcYtVideosCache;
}

export function getCachedYouTubeVideosForChannel(channelId: string): Video[] {
  return getMemoryCache().get(channelId) ?? [];
}

export function shouldAllowPublicYouTubeSync(cooldownMs = 45_000): boolean {
  const last = globalForYtCache.__ptcYtLastPublicSync ?? 0;
  return Date.now() - last >= cooldownMs;
}

export interface YouTubeFeedEntry {
  videoId: string;
  title: string;
  videoUrl: string;
  embedUrl: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
}

export interface YouTubeChannelSyncResult {
  channelId: string;
  slug: string;
  handle: string;
  profileUrl: string;
  youtubeChannelId: string | null;
  ok: boolean;
  feedCount: number;
  added: number;
  updated: number;
  existing: number;
  videos?: VideoWithResources[];
  error?: string;
}

export interface YouTubeSyncSummary {
  ok: boolean;
  syncedAt: string;
  totalChannels: number;
  succeededChannels: number;
  totalAdded: number;
  totalUpdated: number;
  totalExisting: number;
  persistedTo: "supabase" | "mock-store" | "memory";
  channels: YouTubeChannelSyncResult[];
  error?: string;
}

function stripCdata(raw: string): string {
  const trimmed = raw.trim();
  const cdata = trimmed.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return cdata ? cdata[1] : trimmed;
}

function extractTag(xml: string, tagName: string): string {
  const escaped = tagName.replace(":", "\\:");
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i");
  const match = xml.match(re);
  if (!match?.[1]) return "";
  return decodeHtmlEntities(stripCdata(match[1])).trim();
}

function extractTagAttr(xml: string, tagName: string, attr: string): string {
  const escaped = tagName.replace(":", "\\:");
  const re = new RegExp(`<${escaped}[^>]*\\s${attr}=["']([^"']+)["'][^>]*\\/?>`, "i");
  const match = xml.match(re);
  return match?.[1] ? decodeHtmlEntities(match[1]).trim() : "";
}

async function fetchTextWithTimeout(url: string, accept: string): Promise<{ status: number; text: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept-Language": "en-US,en;q=0.9",
        Accept: accept,
      },
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await res.text();
    return { status: res.status, text };
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveYouTubeChannelId(profileUrl: string, handleHint?: string): Promise<string | null> {
  const safeUrl = isAllowedProfileUrl(profileUrl, "youtube");
  if (!safeUrl) return null;

  const directMatch = safeUrl.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{20,28})/i);
  if (directMatch?.[1]) return directMatch[1];

  const cacheKey = safeUrl.toString().toLowerCase().replace(/\/+$/, "");
  const cached = channelIdCache.get(cacheKey);
  if (cached) return cached;

  try {
    const { status, text } = await fetchTextWithTimeout(
      cacheKey,
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    );
    if (status < 400 && text) {
      const html = text.slice(0, 2_500_000);
      const patterns = [
        /feeds\/videos\.xml\?channel_id=(UC[A-Za-z0-9_-]{20,28})/,
        /<meta[^>]+itemprop=["']identifier["'][^>]+content=["'](UC[A-Za-z0-9_-]{20,28})["']/i,
        /<link[^>]+rel=["']canonical["'][^>]+href=["']https?:\/\/(?:www\.)?youtube\.com\/channel\/(UC[A-Za-z0-9_-]{20,28})["']/i,
        /"externalId"\s*:\s*"(UC[A-Za-z0-9_-]{20,28})"/,
        /"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{20,28})"/,
      ];

      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match?.[1]) {
          channelIdCache.set(cacheKey, match[1]);
          return match[1];
        }
      }
    }
  } catch {
    // Fall through to known ID fallback if YouTube blocked HTML fetch.
  }

  const normalizedHandle = (handleHint || safeUrl.pathname.replace(/^\/+@?/, "")).replace(/^@/, "").toLowerCase();
  const known = KNOWN_YOUTUBE_CHANNEL_IDS[normalizedHandle];
  if (known) {
    channelIdCache.set(cacheKey, known);
    return known;
  }
  return null;
}

export function parseYouTubeRssXml(xml: string): YouTubeFeedEntry[] {
  const entries: YouTubeFeedEntry[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const videoId = extractTag(block, "yt:videoId");
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) continue;

    const title = extractTag(block, "title") || `YouTube Video (${videoId})`;
    const linkMatch = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i);
    const rawLink = linkMatch?.[1] ? decodeHtmlEntities(linkMatch[1]).trim() : "";
    const videoUrl =
      rawLink && /^https?:\/\/(?:www\.)?youtube\.com\//i.test(rawLink)
        ? rawLink
        : `https://www.youtube.com/watch?v=${videoId}`;

    const description = extractTag(block, "media:description");
    const thumbnailUrl =
      extractTagAttr(block, "media:thumbnail", "url") || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    const rawPublished = extractTag(block, "published") || extractTag(block, "updated");
    const parsedDate = rawPublished ? new Date(rawPublished) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();

    entries.push({
      videoId,
      title: title.slice(0, 120),
      videoUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      description,
      thumbnailUrl,
      publishedAt,
    });
  }

  return entries;
}

export async function fetchYouTubeChannelFeed(youtubeChannelId: string): Promise<YouTubeFeedEntry[]> {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(youtubeChannelId)}`;
  const { status, text } = await fetchTextWithTimeout(
    feedUrl,
    "application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.8",
  );
  if (status >= 400) {
    throw new Error(`YouTube RSS feed returned HTTP ${status}.`);
  }
  return parseYouTubeRssXml(text);
}

function makeUniqueSlug(title: string, videoId: string, taken: Set<string>): string {
  const base = (slugify(title) || `yt-${videoId.toLowerCase()}`).slice(0, 52);
  if (!taken.has(base)) {
    taken.add(base);
    return base;
  }
  const withId = `${base}-${videoId.slice(0, 6).toLowerCase()}`;
  if (!taken.has(withId)) {
    taken.add(withId);
    return withId;
  }
  for (let i = 2; i < 200; i += 1) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) {
      taken.add(candidate);
      return candidate;
    }
  }
  const fallback = `${base}-${randomUUID().slice(0, 6)}`;
  taken.add(fallback);
  return fallback;
}

export async function syncYouTubeChannels(
  channelSlugFilter?: string,
  options?: { isPublicTrigger?: boolean },
): Promise<YouTubeSyncSummary> {
  const syncedAt = new Date().toISOString();
  if (options?.isPublicTrigger) {
    globalForYtCache.__ptcYtLastPublicSync = Date.now();
  }

  const useSupabase = isSupabaseConfigured();
  const serviceClient = useSupabase ? createSupabaseServiceClient() : null;
  const supabase = useSupabase ? serviceClient ?? (await createSupabaseServerClient()) : null;
  const canPersistToSupabase = Boolean(useSupabase && (serviceClient || !options?.isPublicTrigger));

  let ytChannels: Channel[] = [];
  let existingVideos: Video[] = [];

  if (useSupabase && supabase) {
    const [chRes, vidRes] = await Promise.all([
      supabase.from("channels").select("*").eq("platform", "youtube").order("display_order", { ascending: true }),
      supabase.from("videos").select("*"),
    ]);
    if (chRes.error) {
      return {
        ok: false,
        syncedAt,
        totalChannels: 0,
        succeededChannels: 0,
        totalAdded: 0,
        totalUpdated: 0,
        totalExisting: 0,
        persistedTo: "memory",
        channels: [],
        error: `Could not load YouTube channels: ${chRes.error.message}`,
      };
    }
    if (vidRes.error) {
      return {
        ok: false,
        syncedAt,
        totalChannels: 0,
        succeededChannels: 0,
        totalAdded: 0,
        totalUpdated: 0,
        totalExisting: 0,
        persistedTo: "memory",
        channels: [],
        error: `Could not load existing videos: ${vidRes.error.message}`,
      };
    }
    ytChannels = (chRes.data ?? []) as unknown as Channel[];
    existingVideos = (vidRes.data ?? []) as unknown as Video[];
  } else {
    const db = readMockDb();
    ytChannels = db.channels.filter((c) => c.platform === "youtube");
    existingVideos = db.videos;
  }

  if (channelSlugFilter) {
    const wanted = channelSlugFilter.trim().toLowerCase();
    const wantedNorm = wanted.replace(/^@/, "").replace(/[_-]+/g, "");
    ytChannels = ytChannels.filter((c) => {
      const slugMatch = c.slug.toLowerCase() === wanted;
      const handleMatch = c.handle.replace(/^@/, "").toLowerCase() === wanted.replace(/^@/, "");
      const normMatch = c.slug.replace(/[_-]+/g, "").toLowerCase() === wantedNorm;
      return slugMatch || handleMatch || normMatch || c.id === channelSlugFilter;
    });
  }

  const takenSlugs = new Set(existingVideos.map((v) => v.slug));
  const existingByVideoId = new Map<string, Video>();
  for (const video of existingVideos) {
    const parsed = parseVideoUrl(video.video_url);
    if (parsed.embedType === "youtube" && parsed.providerId) {
      existingByVideoId.set(parsed.providerId, video);
    }
  }

  const results: YouTubeChannelSyncResult[] = [];
  let totalAdded = 0;
  let totalUpdated = 0;
  let totalExisting = 0;
  let persistedAnySupabase = false;
  const mockDbToWrite = useSupabase ? null : readMockDb();
  const memCache = getMemoryCache();

  for (const channel of ytChannels) {
    try {
      const youtubeChannelId = await resolveYouTubeChannelId(channel.profile_url, channel.handle);
      if (!youtubeChannelId) {
        results.push({
          channelId: channel.id,
          slug: channel.slug,
          handle: channel.handle,
          profileUrl: channel.profile_url,
          youtubeChannelId: null,
          ok: false,
          feedCount: 0,
          added: 0,
          updated: 0,
          existing: 0,
          error: `Could not resolve YouTube channel_id for ${channel.handle}.`,
        });
        continue;
      }

      const entries = await fetchYouTubeChannelFeed(youtubeChannelId);
      let added = 0;
      let updated = 0;
      let existingCount = 0;
      const channelVideosOut: Video[] = [];

      for (const entry of entries) {
        const existing = existingByVideoId.get(entry.videoId);
        if (existing) {
          existingCount += 1;
          const patch: Partial<Pick<Video, "thumbnail_url" | "blog_script">> = {};
          if (!existing.thumbnail_url && entry.thumbnailUrl) patch.thumbnail_url = entry.thumbnailUrl;
          if (!existing.blog_script.trim() && entry.description) patch.blog_script = entry.description;

          if (Object.keys(patch).length > 0) {
            if (useSupabase && supabase && canPersistToSupabase) {
              const updRes = await supabase.from("videos").update(patch).eq("id", existing.id);
              if (!updRes.error) {
                updated += 1;
                persistedAnySupabase = true;
              }
            } else if (mockDbToWrite) {
              const found = mockDbToWrite.videos.find((v) => v.id === existing.id);
              if (found) {
                Object.assign(found, patch);
                updated += 1;
              }
            }
          }
          channelVideosOut.push({ ...existing, ...patch });
          continue;
        }

        const slug = makeUniqueSlug(entry.title, entry.videoId, takenSlugs);
        const newVideo: Video = {
          id: `yt-${entry.videoId}`,
          channel_id: channel.id,
          slug,
          title: entry.title,
          video_url: entry.videoUrl,
          embed_type: "youtube",
          thumbnail_url: entry.thumbnailUrl,
          blog_script: entry.description,
          is_published: true,
          created_at: entry.publishedAt,
        };

        if (useSupabase && supabase && canPersistToSupabase) {
          const ins = await supabase
            .from("videos")
            .insert({
              channel_id: newVideo.channel_id,
              slug: newVideo.slug,
              title: newVideo.title,
              video_url: newVideo.video_url,
              embed_type: newVideo.embed_type,
              thumbnail_url: newVideo.thumbnail_url,
              blog_script: newVideo.blog_script,
              is_published: true,
              created_at: newVideo.created_at,
            })
            .select("id")
            .maybeSingle();
          if (!ins.error) {
            if (ins.data && (ins.data as { id?: string }).id) {
              newVideo.id = (ins.data as { id: string }).id;
            }
            added += 1;
            persistedAnySupabase = true;
            existingByVideoId.set(entry.videoId, newVideo);
          }
        } else if (mockDbToWrite) {
          newVideo.id = randomUUID();
          mockDbToWrite.videos.push(newVideo);
          existingByVideoId.set(entry.videoId, newVideo);
          added += 1;
        } else {
          // Read-only / anonymous Supabase fallback: keep in memory so public page still renders real videos.
          existingByVideoId.set(entry.videoId, newVideo);
          added += 1;
        }

        channelVideosOut.push(newVideo);
      }

      // Always refresh in-memory cache with sorted real videos for this channel.
      channelVideosOut.sort((a, b) => b.created_at.localeCompare(a.created_at));
      memCache.set(channel.id, channelVideosOut);

      totalAdded += added;
      totalUpdated += updated;
      totalExisting += existingCount;

      results.push({
        channelId: channel.id,
        slug: channel.slug,
        handle: channel.handle,
        profileUrl: channel.profile_url,
        youtubeChannelId,
        ok: true,
        feedCount: entries.length,
        added,
        updated,
        existing: existingCount,
        videos: channelVideosOut.map((v) => ({ ...v, resources: [] })),
      });
    } catch (error) {
      results.push({
        channelId: channel.id,
        slug: channel.slug,
        handle: channel.handle,
        profileUrl: channel.profile_url,
        youtubeChannelId: null,
        ok: false,
        feedCount: 0,
        added: 0,
        updated: 0,
        existing: 0,
        error:
          error instanceof Error
            ? error.name === "AbortError"
              ? "Timed out reaching YouTube."
              : error.message
            : "Failed to sync YouTube feed.",
      });
    }
  }

  if (mockDbToWrite && (totalAdded > 0 || totalUpdated > 0)) {
    writeMockDb(mockDbToWrite);
  }

  if (totalAdded > 0 || totalUpdated > 0) {
    try {
      revalidatePath("/", "layout");
    } catch {
      // best effort
    }
  }

  const succeededChannels = results.filter((r) => r.ok).length;
  const persistedTo = persistedAnySupabase
    ? "supabase"
    : mockDbToWrite && (totalAdded > 0 || totalUpdated > 0)
      ? "mock-store"
      : "memory";

  return {
    ok: succeededChannels > 0 || ytChannels.length === 0,
    syncedAt,
    totalChannels: ytChannels.length,
    succeededChannels,
    totalAdded,
    totalUpdated,
    totalExisting,
    persistedTo,
    channels: results,
    error:
      succeededChannels === 0 && ytChannels.length > 0
        ? "Could not reach any YouTube RSS feed right now. Check server network access or channel handles."
        : undefined,
  };
}
