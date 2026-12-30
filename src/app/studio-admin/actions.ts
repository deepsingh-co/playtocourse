"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  MOCK_ADMIN_COOKIE,
  createMockAdminToken,
  requireAdmin,
  safeEqual,
} from "@/lib/admin-auth";
import {
  DEFAULT_STEP1_LABEL,
  DEFAULT_STEP2_LABEL,
  getAdminEmail,
  getAdminSecretPath,
  getMockAdminPassword,
  isMockAdminAllowed,
  isSupabaseConfigured,
} from "@/lib/config";
import { parseVideoUrl } from "@/lib/embedParser";
import {
  RESOURCE_TYPES,
  isSafeAssetUrl,
  isSafeHttpUrl,
  normalizeHexColor,
  platformFromHandle,
  slugify,
  withAt,
} from "@/lib/format";
import { readMockDb, writeMockDb } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ActionResult,
  Channel,
  ChannelPayload,
  Platform,
  Resource,
  ResourceDraft,
  Video,
  VideoPayload,
} from "@/lib/types";

export interface LoginState {
  error: string | null;
  email?: string;
}

function refreshApp() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // best effort
  }
}

/* ---------------------------------- AUTH ---------------------------------- */

export async function loginAdmin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextRaw = String(formData.get("next") ?? "");
  const adminPath = getAdminSecretPath();

  if (!email || !password) {
    return { error: "Enter your admin email and password.", email };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return { error: "Invalid email or password.", email };
      }
      if ((data.user.email ?? "").toLowerCase() !== getAdminEmail()) {
        await supabase.auth.signOut();
        return { error: "This account is not authorised for admin access.", email };
      }
      // Database-side gate: email must exist in public.admin_users (RLS lets a user read only their own row).
      const allowRes = await supabase
        .from("admin_users")
        .select("email")
        .eq("email", email.toLowerCase())
        .maybeSingle();
      if (allowRes.error || !allowRes.data) {
        await supabase.auth.signOut();
        return {
          error: "This account is not on the admin allow-list. Add your email to public.admin_users first.",
          email,
        };
      }
    } catch {
      return { error: "Could not reach the authentication service. Try again.", email };
    }
  } else {
    if (!isMockAdminAllowed()) {
      return {
        error: "Admin login is locked on this deployment. Connect Supabase and add the admin environment variables first.",
        email,
      };
    }
    if (email !== getAdminEmail() || !safeEqual(password, getMockAdminPassword())) {
      return { error: "Invalid email or password.", email };
    }
    const cookieStore = await cookies();
    cookieStore.set(MOCK_ADMIN_COOKIE, createMockAdminToken(email), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
  }

  let destination = `${adminPath}/dashboard`;
  if (
    nextRaw.startsWith(`${adminPath}/`) &&
    !nextRaw.includes("//") &&
    !nextRaw.startsWith(`${adminPath}/login`)
  ) {
    destination = nextRaw;
  }
  redirect(destination);
}

export async function logoutAdmin(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // ignore sign-out transport errors
    }
  }
  const cookieStore = await cookies();
  cookieStore.set(MOCK_ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  redirect(`${getAdminSecretPath()}/login`);
}

/* -------------------------------- VALIDATION ------------------------------- */

function cleanString(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalizeResources(input: ResourceDraft[]):
  | { ok: true; resources: ResourceDraft[] }
  | { ok: false; error: string } {
  if (!Array.isArray(input)) return { ok: false, error: "Resources payload is invalid." };
  if (input.length > 20) return { ok: false, error: "Attach at most 20 resources per video." };

  const out: ResourceDraft[] = [];
  for (let index = 0; index < input.length; index += 1) {
    const raw = input[index];
    const n = index + 1;
    if (!raw || !RESOURCE_TYPES.includes(raw.type)) {
      return { ok: false, error: `Resource ${n} has an unsupported type.` };
    }
    const label = cleanString(raw.label, 80);
    if (!label) return { ok: false, error: `Resource ${n}: add a label.` };

    const rawUrl = cleanString(raw.url, 2000);
    const rawContent = typeof raw.content === "string" ? raw.content.trim() : "";
    const fileName = cleanString(raw.file_name, 120) || null;
    const id = typeof raw.id === "string" && /^[A-Za-z0-9_-]{4,80}$/.test(raw.id) ? raw.id : undefined;

    let url: string | null = null;
    let content: string | null = null;

    if (raw.type === "link") {
      if (!isSafeHttpUrl(rawUrl)) return { ok: false, error: `Resource ${n} (${label}): enter a valid http(s) link.` };
      url = rawUrl;
    } else if (raw.type === "pdf" || raw.type === "image") {
      if (!isSafeAssetUrl(rawUrl)) {
        return { ok: false, error: `Resource ${n} (${label}): upload the ${raw.type === "pdf" ? "PDF" : "image"} first.` };
      }
      url = rawUrl;
    } else if (raw.type === "prompt") {
      if (!rawContent) return { ok: false, error: `Resource ${n} (${label}): add the prompt text.` };
      if (rawContent.length > 50_000) return { ok: false, error: `Resource ${n} (${label}): prompt is too long.` };
      content = rawContent;
    } else {
      // skill
      if (rawUrl) {
        if (!isSafeAssetUrl(rawUrl)) return { ok: false, error: `Resource ${n} (${label}): skill file URL is invalid.` };
        url = rawUrl;
      }
      if (rawContent) {
        if (rawContent.length > 120_000) return { ok: false, error: `Resource ${n} (${label}): skill text is too long.` };
        content = rawContent;
      }
      if (!url && !content) {
        return { ok: false, error: `Resource ${n} (${label}): upload a .md/.skill file or paste skill text.` };
      }
    }

    out.push({ id, type: raw.type, label, url, content, file_name: fileName, display_order: index });
  }
  return { ok: true, resources: out };
}

function uniqueSlug(base: string, taken: Set<string>): string {
  const root = (slugify(base) || "post").slice(0, 56);
  if (!taken.has(root)) return root;
  for (let i = 2; i < 200; i += 1) {
    const candidate = `${root}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${root}-${randomUUID().slice(0, 6)}`;
}

/* --------------------------------- POSTS ---------------------------------- */

export async function savePost(payload: VideoPayload): Promise<ActionResult> {
  await requireAdmin();
  try {
    if (!payload || typeof payload !== "object") return { ok: false, error: "Invalid post payload." };

    const title = cleanString(payload.title, 120);
    if (title.length < 2) return { ok: false, error: "Add a video title (at least 2 characters)." };
    if (title.length > 100) return { ok: false, error: "Keep the title under 100 characters." };

    const blogContent = typeof payload.blog_content === "string" ? payload.blog_content.trim() : "";
    if (!blogContent) return { ok: false, error: "Write the blog post content before publishing." };
    if (blogContent.length > 200_000) return { ok: false, error: "Blog post is too long." };

    const excerpt = cleanString(payload.excerpt, 320);
    if (excerpt.length > 300) return { ok: false, error: "Keep the SEO excerpt under 300 characters." };

    const rawThumbnail = cleanString(payload.thumbnail_url, 2000);
    if (rawThumbnail && !isSafeAssetUrl(rawThumbnail)) {
      return { ok: false, error: "Thumbnail URL must be a valid https:// image link (or leave it empty for the auto thumbnail)." };
    }

    const parsed = parseVideoUrl(cleanString(payload.video_url, 500));
    if (parsed.embedType === "none" || parsed.error || !parsed.embedUrl) {
      return { ok: false, error: parsed.error || "Paste a supported YouTube or Instagram video link." };
    }
    if (payload.platform !== "insta" && payload.platform !== "youtube") {
      return { ok: false, error: "Choose a valid platform." };
    }
    const expectedEmbed = payload.platform === "youtube" ? "youtube" : "instagram";
    if (parsed.embedType !== expectedEmbed) {
      return {
        ok: false,
        error:
          expectedEmbed === "youtube"
            ? "YouTube posts need a YouTube video link. Switch platform or paste a YouTube URL."
            : "Instagram posts need an Instagram reel/post link. Switch platform or paste an Instagram URL.",
      };
    }

    const channelId = cleanString(payload.channel_id, 80);
    if (!channelId) return { ok: false, error: "Select a channel." };

    const normalized = normalizeResources(payload.resources);
    if (!normalized.ok) return { ok: false, error: normalized.error };

    const isEdit = Boolean(payload.id);
    const videoFields = {
      channel_id: channelId,
      title,
      video_url: cleanString(payload.video_url, 500),
      embed_type: parsed.embedType,
      thumbnail_url: rawThumbnail || null,
      excerpt,
      blog_content: blogContent,
      is_published: true,
    };

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const channelRes = await supabase.from("channels").select("id, platform").eq("id", channelId).maybeSingle();
      if (channelRes.error || !channelRes.data) return { ok: false, error: "Selected channel was not found." };
      if ((channelRes.data as { platform: Platform }).platform !== payload.platform) {
        return { ok: false, error: "Selected channel does not belong to this platform." };
      }

      if (isEdit) {
        const id = cleanString(payload.id, 80);
        const existingRes = await supabase.from("videos").select("id, slug").eq("id", id).maybeSingle();
        if (existingRes.error || !existingRes.data) return { ok: false, error: "Post was not found." };
        const slug = (existingRes.data as { slug: string }).slug;

        const updateRes = await supabase.from("videos").update(videoFields).eq("id", id);
        if (updateRes.error) return { ok: false, error: `Could not update post: ${updateRes.error.message}` };

        const existingResourcesRes = await supabase.from("resources").select("id").eq("video_id", id);
        if (existingResourcesRes.error) return { ok: false, error: existingResourcesRes.error.message };
        const existingIds = new Set((existingResourcesRes.data ?? []).map((r) => (r as { id: string }).id));
        const keptIds = new Set<string>();

        for (const resource of normalized.resources) {
          const row = {
            video_id: id,
            type: resource.type,
            label: resource.label,
            url: resource.url,
            content: resource.content,
            file_name: resource.file_name,
            display_order: resource.display_order,
          };
          if (resource.id && existingIds.has(resource.id)) {
            const upd = await supabase.from("resources").update(row).eq("id", resource.id).eq("video_id", id);
            if (upd.error) return { ok: false, error: `Could not update resource: ${upd.error.message}` };
            keptIds.add(resource.id);
          } else {
            const ins = await supabase.from("resources").insert(row);
            if (ins.error) return { ok: false, error: `Could not add resource: ${ins.error.message}` };
          }
        }

        const toDelete = [...existingIds].filter((rid) => !keptIds.has(rid));
        if (toDelete.length > 0) {
          const del = await supabase.from("resources").delete().in("id", toDelete);
          if (del.error) return { ok: false, error: `Could not remove old resources: ${del.error.message}` };
        }
        refreshApp();
        return { ok: true, slug };
      }

      const slugsRes = await supabase.from("videos").select("slug");
      const taken = new Set((slugsRes.data ?? []).map((r) => (r as { slug: string }).slug));
      const slug = uniqueSlug(title, taken);

      const insertRes = await supabase
        .from("videos")
        .insert({ ...videoFields, slug })
        .select("id, slug")
        .single();
      if (insertRes.error || !insertRes.data) {
        return { ok: false, error: `Could not publish post: ${insertRes.error?.message ?? "unknown error"}` };
      }
      const created = insertRes.data as { id: string; slug: string };

      if (normalized.resources.length > 0) {
        const rows = normalized.resources.map((resource) => ({
          video_id: created.id,
          type: resource.type,
          label: resource.label,
          url: resource.url,
          content: resource.content,
          file_name: resource.file_name,
          display_order: resource.display_order,
        }));
        const resIns = await supabase.from("resources").insert(rows);
        if (resIns.error) {
          // Roll back the video so we never leave a half-published post.
          await supabase.from("videos").delete().eq("id", created.id);
          return { ok: false, error: `Could not attach resources: ${resIns.error.message}` };
        }
      }
      refreshApp();
      return { ok: true, slug: created.slug };
    }

    // Mock preview mode
    const db = readMockDb();
    const channel = db.channels.find((c) => c.id === channelId);
    if (!channel) return { ok: false, error: "Selected channel was not found." };
    if (channel.platform !== payload.platform) {
      return { ok: false, error: "Selected channel does not belong to this platform." };
    }

    const now = new Date().toISOString();
    if (isEdit) {
      const id = cleanString(payload.id, 80);
      const existing = db.videos.find((v) => v.id === id);
      if (!existing) return { ok: false, error: "Post was not found." };
      Object.assign(existing, videoFields);

      const existingResources = db.resources.filter((r) => r.video_id === id);
      const existingIds = new Set(existingResources.map((r) => r.id));
      const keptIds = new Set<string>();
      const nextResources: Resource[] = [];

      for (const resource of normalized.resources) {
        if (resource.id && existingIds.has(resource.id)) {
          const found = existingResources.find((r) => r.id === resource.id);
          if (found) {
            Object.assign(found, {
              type: resource.type,
              label: resource.label,
              url: resource.url,
              content: resource.content,
              file_name: resource.file_name,
              display_order: resource.display_order,
            });
            keptIds.add(found.id);
            nextResources.push(found);
          }
        } else {
          nextResources.push({
            id: randomUUID(),
            video_id: id,
            type: resource.type,
            label: resource.label,
            url: resource.url,
            content: resource.content,
            file_name: resource.file_name,
            click_count: 0,
            display_order: resource.display_order,
            created_at: now,
          });
        }
      }
      db.resources = db.resources.filter((r) => r.video_id !== id || keptIds.has(r.id)).concat(
        nextResources.filter((r) => !existingIds.has(r.id)),
      );
      writeMockDb(db);
      refreshApp();
      return { ok: true, slug: existing.slug };
    }

    const slug = uniqueSlug(title, new Set(db.videos.map((v) => v.slug)));
    const video: Video = {
      id: randomUUID(),
      channel_id: channelId,
      slug,
      title: videoFields.title,
      video_url: videoFields.video_url,
      embed_type: videoFields.embed_type,
      thumbnail_url: videoFields.thumbnail_url,
      excerpt: videoFields.excerpt,
      blog_content: videoFields.blog_content,
      is_published: true,
      created_at: now,
    };
    db.videos.push(video);
    for (const resource of normalized.resources) {
      db.resources.push({
        id: randomUUID(),
        video_id: video.id,
        type: resource.type,
        label: resource.label,
        url: resource.url,
        content: resource.content,
        file_name: resource.file_name,
        click_count: 0,
        display_order: resource.display_order,
        created_at: now,
      });
    }
    writeMockDb(db);
    refreshApp();
    return { ok: true, slug };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the post." };
  }
}

export async function deletePost(id: string): Promise<ActionResult> {
  await requireAdmin();
  const cleanId = cleanString(id, 80);
  if (!cleanId) return { ok: false, error: "Missing post id." };
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const del = await supabase.from("videos").delete().eq("id", cleanId);
      if (del.error) return { ok: false, error: `Could not delete post: ${del.error.message}` };
    } else {
      const db = readMockDb();
      const exists = db.videos.some((v) => v.id === cleanId);
      if (!exists) return { ok: false, error: "Post was not found." };
      db.videos = db.videos.filter((v) => v.id !== cleanId);
      db.resources = db.resources.filter((r) => r.video_id !== cleanId);
      writeMockDb(db);
    }
    refreshApp();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not delete the post." };
  }
}

/* -------------------------------- CHANNELS -------------------------------- */

export async function upsertChannel(payload: ChannelPayload): Promise<ActionResult> {
  await requireAdmin();
  try {
    if (!payload || typeof payload !== "object") return { ok: false, error: "Invalid channel payload." };
    if (payload.platform !== "insta" && payload.platform !== "youtube") {
      return { ok: false, error: "Choose a valid platform." };
    }
    const name = cleanString(payload.name, 60);
    if (name.length < 2) return { ok: false, error: "Channel name must be at least 2 characters." };

    const rawHandle = cleanString(payload.handle, 40);
    if (!/^@?[A-Za-z0-9._]{2,30}$/.test(rawHandle)) {
      return { ok: false, error: "Handle should look like @yourhandle (letters, numbers, dots, underscores)." };
    }
    const handle = withAt(rawHandle);

    const bio = cleanString(payload.bio, 320);
    if (!bio) return { ok: false, error: "Add a short channel bio." };

    const profileUrl = cleanString(payload.profile_url, 500);
    if (!isSafeHttpUrl(profileUrl)) return { ok: false, error: "Enter a valid profile URL (https://...)." };

    const avatarUrl = cleanString(payload.avatar_url, 2000) || null;
    if (avatarUrl && !(avatarUrl.startsWith("data:image/") || isSafeAssetUrl(avatarUrl))) {
      return { ok: false, error: "Avatar image URL is invalid." };
    }

    const badge = cleanString(payload.badge, 24) || "NEW!";
    const accent = normalizeHexColor(payload.accent_color, "#FFE14D");
    const step1 = cleanString(payload.step1_label, 40) || DEFAULT_STEP1_LABEL;
    const step2 = cleanString(payload.step2_label, 40) || DEFAULT_STEP2_LABEL;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (payload.id) {
        const upd = await supabase
          .from("channels")
          .update({
            platform: payload.platform,
            name,
            handle,
            profile_url: profileUrl,
            avatar_url: avatarUrl,
            bio,
            badge,
            accent_color: accent,
            step1_label: step1,
            step2_label: step2,
          })
          .eq("id", payload.id)
          .select("id, slug")
          .maybeSingle();
        if (upd.error || !upd.data) return { ok: false, error: `Could not update channel: ${upd.error?.message ?? "not found"}` };
        refreshApp();
        return { ok: true, slug: (upd.data as { slug: string }).slug };
      }

      const allRes = await supabase.from("channels").select("slug, display_order");
      const rows = (allRes.data ?? []) as { slug: string; display_order: number }[];
      const slug = uniqueSlug(platformFromHandle(handle) || name, new Set(rows.map((r) => r.slug)));
      const order = rows.reduce((max, r) => Math.max(max, r.display_order), 0) + 1;
      const ins = await supabase
        .from("channels")
        .insert({
          slug,
          platform: payload.platform,
          name,
          handle,
          profile_url: profileUrl,
          avatar_url: avatarUrl,
          bio,
          badge,
          accent_color: accent,
          step1_label: step1,
          step2_label: step2,
          display_order: order,
        })
        .select("slug")
        .single();
      if (ins.error || !ins.data) return { ok: false, error: `Could not add channel: ${ins.error?.message ?? "unknown error"}` };
      refreshApp();
      return { ok: true, slug: (ins.data as { slug: string }).slug };
    }

    const db = readMockDb();
    if (payload.id) {
      const existing = db.channels.find((c) => c.id === payload.id);
      if (!existing) return { ok: false, error: "Channel was not found." };
      Object.assign(existing, {
        platform: payload.platform,
        name,
        handle,
        profile_url: profileUrl,
        avatar_url: avatarUrl,
        bio,
        badge,
        accent_color: accent,
        step1_label: step1,
        step2_label: step2,
      });
      writeMockDb(db);
      refreshApp();
      return { ok: true, slug: existing.slug };
    }

    const slug = uniqueSlug(platformFromHandle(handle) || name, new Set(db.channels.map((c) => c.slug)));
    const order = db.channels.reduce((max, c) => Math.max(max, c.display_order), 0) + 1;
    const channel: Channel = {
      id: randomUUID(),
      slug,
      platform: payload.platform,
      name,
      handle,
      profile_url: profileUrl,
      avatar_url: avatarUrl,
      bio,
      badge,
      accent_color: accent,
      step1_label: step1,
      step2_label: step2,
      display_order: order,
      created_at: new Date().toISOString(),
    };
    db.channels.push(channel);
    writeMockDb(db);
    refreshApp();
    return { ok: true, slug };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the channel." };
  }
}

/* ------------------------------ CONTACT INBOX ------------------------------ */

export async function setMessageRead(id: string, isRead: boolean): Promise<ActionResult> {
  await requireAdmin();
  const cleanId = cleanString(id, 80);
  if (!cleanId) return { ok: false, error: "Missing message id." };
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const res = await supabase.from("contact_messages").update({ is_read: Boolean(isRead) }).eq("id", cleanId);
      if (res.error) return { ok: false, error: `Could not update message: ${res.error.message}` };
    } else {
      const db = readMockDb();
      const target = db.messages.find((m) => m.id === cleanId);
      if (!target) return { ok: false, error: "Message was not found." };
      target.is_read = Boolean(isRead);
      writeMockDb(db);
    }
    refreshApp();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update the message." };
  }
}

export async function markAllMessagesRead(): Promise<ActionResult> {
  await requireAdmin();
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const res = await supabase.from("contact_messages").update({ is_read: true }).eq("is_read", false);
      if (res.error) return { ok: false, error: `Could not update messages: ${res.error.message}` };
    } else {
      const db = readMockDb();
      for (const message of db.messages) message.is_read = true;
      writeMockDb(db);
    }
    refreshApp();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not update messages." };
  }
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  await requireAdmin();
  const cleanId = cleanString(id, 80);
  if (!cleanId) return { ok: false, error: "Missing message id." };
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const res = await supabase.from("contact_messages").delete().eq("id", cleanId);
      if (res.error) return { ok: false, error: `Could not delete message: ${res.error.message}` };
    } else {
      const db = readMockDb();
      const exists = db.messages.some((m) => m.id === cleanId);
      if (!exists) return { ok: false, error: "Message was not found." };
      db.messages = db.messages.filter((m) => m.id !== cleanId);
      writeMockDb(db);
    }
    refreshApp();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not delete the message." };
  }
}
