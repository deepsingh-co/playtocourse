export type Platform = "insta" | "youtube";
export type ResourceType = "link" | "pdf" | "image" | "prompt" | "skill";
export type EmbedType = "youtube" | "instagram" | "none";

export interface Channel {
  id: string;
  slug: string;
  platform: Platform;
  name: string;
  handle: string;
  profile_url: string;
  avatar_url: string | null;
  bio: string;
  badge: string;
  accent_color: string;
  step1_label: string;
  step2_label: string;
  display_order: number;
  created_at: string;
}

export interface Video {
  id: string;
  channel_id: string;
  slug: string;
  title: string;
  video_url: string;
  embed_type: EmbedType;
  thumbnail_url: string | null;
  blog_script: string;
  is_published: boolean;
  created_at: string;
}

export interface Resource {
  id: string;
  video_id: string;
  type: ResourceType;
  label: string;
  url: string | null;
  content: string | null;
  file_name: string | null;
  click_count: number;
  display_order: number;
  created_at: string;
}

export interface VideoWithResources extends Video {
  resources: Resource[];
}

export interface ChannelWithVideos extends Channel {
  videos: VideoWithResources[];
}

export interface VideoDetail extends VideoWithResources {
  channel: Channel;
}

export interface ResourceDraft {
  id?: string;
  type: ResourceType;
  label: string;
  url: string | null;
  content: string | null;
  file_name: string | null;
  display_order: number;
}

export interface VideoPayload {
  id?: string;
  platform: Platform;
  channel_id: string;
  title: string;
  video_url: string;
  embed_type: EmbedType;
  thumbnail_url: string | null;
  blog_script: string;
  resources: ResourceDraft[];
}

export interface ChannelPayload {
  id?: string;
  platform: Platform;
  name: string;
  handle: string;
  bio: string;
  profile_url: string;
  avatar_url: string | null;
  badge: string;
  accent_color: string;
  step1_label: string;
  step2_label: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  slug?: string;
}

export interface ChannelSyncItem {
  channelId: string;
  handle: string;
  platform: Platform;
  ok: boolean;
  rateLimited?: boolean;
  updatedFields: string[];
  message: string;
}

export interface SyncProfilesResult {
  ok: boolean;
  results: ChannelSyncItem[];
  error?: string;
}
