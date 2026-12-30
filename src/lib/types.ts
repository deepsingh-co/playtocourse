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
  /** Short SEO summary shown on cards, in meta description tags and at the top of the blog post. */
  excerpt: string;
  /** Markdown blog post body (rendered as a formatted article on /blog/[slug]). */
  blog_content: string;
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

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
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
  excerpt: string;
  blog_content: string;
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

/** Serialisable card model for blog listings, related guides and search. */
export interface BlogCardData {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  thumbnail_url: string | null;
  video_url: string;
  embed_type: EmbedType;
  created_at: string;
  readMinutes: number;
  channel: Pick<Channel, "name" | "handle" | "platform" | "accent_color" | "avatar_url" | "slug">;
  resources: Pick<Resource, "type">[];
}
