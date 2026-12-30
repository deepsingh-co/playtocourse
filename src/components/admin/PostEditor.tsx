"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  Code,
  ExternalLink,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Link2,
  List,
  Loader2,
  Pencil,
  Quote,
  Rocket,
  Search,
  Send,
  Type,
} from "lucide-react";
import { savePost } from "@/app/studio-admin/actions";
import { MarkdownLite } from "@/components/MarkdownLite";
import { VideoEmbed } from "@/components/VideoEmbed";
import { useToast } from "@/components/Toast";
import { ResourceUploader, type EditorResource } from "@/components/admin/ResourceUploader";
import { contentStats } from "@/lib/blog";
import { parseVideoUrl } from "@/lib/embedParser";
import { RESOURCE_META, cn, isSafeHttpUrl } from "@/lib/format";
import type { EmbedType, Platform, ResourceDraft, ResourceType } from "@/lib/types";

export interface EditorChannel {
  id: string;
  name: string;
  handle: string;
  platform: Platform;
  accent_color: string;
}

export interface EditorResourceInitial {
  id: string;
  type: ResourceType;
  label: string;
  url: string | null;
  content: string | null;
  file_name: string | null;
}

export interface EditorInitialVideo {
  id: string;
  channel_id: string;
  title: string;
  video_url: string;
  embed_type: EmbedType;
  thumbnail_url: string | null;
  excerpt: string;
  blog_content: string;
  platform: Platform;
  resources: EditorResourceInitial[];
}

function SectionCard({
  number,
  title,
  note,
  children,
  id,
}: {
  number: string;
  title: string;
  note?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="brut-card overflow-hidden" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-brut border-ink bg-white/70 px-4 py-3 sm:px-5">
        <h2 className="flex items-center gap-2.5 text-base font-black uppercase tracking-tight sm:text-lg">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-ink bg-sun font-mono-code text-xs font-black">
            {number}
          </span>
          {title}
        </h2>
        {note ? <span className="text-[11px] font-bold uppercase tracking-wide text-ink/50">{note}</span> : null}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function PostEditor({
  adminPath,
  channels,
  initialVideo,
}: {
  adminPath: string;
  channels: EditorChannel[];
  initialVideo?: EditorInitialVideo;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(initialVideo);

  const [platform, setPlatform] = useState<Platform>(initialVideo?.platform ?? "insta");
  const [channelId, setChannelId] = useState<string>(initialVideo?.channel_id ?? "");
  const [videoUrl, setVideoUrl] = useState(initialVideo?.video_url ?? "");
  const [title, setTitle] = useState(initialVideo?.title ?? "");
  const [excerpt, setExcerpt] = useState(initialVideo?.excerpt ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(initialVideo?.thumbnail_url ?? "");
  const [content, setContent] = useState(initialVideo?.blog_content ?? "");
  const [contentTab, setContentTab] = useState<"write" | "preview">("write");
  const [resources, setResources] = useState<EditorResource[]>(() =>
    (initialVideo?.resources ?? []).map((resource) => ({
      key: resource.id,
      id: resource.id,
      type: resource.type,
      label: resource.label,
      url: resource.url ?? "",
      content: resource.content ?? "",
      fileName: resource.file_name ?? "",
      originalName: "",
      uploading: false,
      progress: 100,
      error: null,
    })),
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredChannels = useMemo(
    () => channels.filter((channel) => channel.platform === platform),
    [channels, platform],
  );

  // Keep the selected channel valid when the platform changes.
  useEffect(() => {
    if (!filteredChannels.some((channel) => channel.id === channelId)) {
      setChannelId(filteredChannels[0]?.id ?? "");
    }
  }, [filteredChannels, channelId]);

  // If no channel was preselected, pick the first one for the initial platform.
  useEffect(() => {
    if (!channelId && filteredChannels.length > 0) setChannelId(filteredChannels[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedChannel = channels.find((channel) => channel.id === channelId) ?? null;
  const parsed = useMemo(() => parseVideoUrl(videoUrl), [videoUrl]);
  const embedReady = parsed.embedType !== "none" && !parsed.error;
  const parsedPlatform: Platform | null =
    parsed.embedType === "youtube" ? "youtube" : parsed.embedType === "instagram" ? "insta" : null;
  const platformMismatch = Boolean(embedReady && parsedPlatform && parsedPlatform !== platform);
  const stats = useMemo(() => contentStats(content), [content]);

  const trimmedThumbnail = thumbnailUrl.trim();
  const thumbnailIsSafe = !trimmedThumbnail || isSafeHttpUrl(trimmedThumbnail) || trimmedThumbnail.startsWith("/");
  const effectiveThumbnail = thumbnailIsSafe ? trimmedThumbnail || parsed.thumbnailUrl || null : null;

  // Debounce the live preview so iframes don't reload on every keystroke.
  const [previewUrl, setPreviewUrl] = useState(videoUrl);
  useEffect(() => {
    const timer = window.setTimeout(() => setPreviewUrl(videoUrl), 450);
    return () => window.clearTimeout(timer);
  }, [videoUrl]);
  const previewParsed = useMemo(() => parseVideoUrl(previewUrl), [previewUrl]);

  function applyWrap(before: string, after: string, placeholder: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    setContentTab("write");
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function prefixLine(prefix: string) {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const next = content.slice(0, lineStart) + prefix + content.slice(lineStart);
    setContent(next);
    setContentTab("write");
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + prefix.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function validate(): string | null {
    if (!platform) return "Choose a platform.";
    if (!channelId || !selectedChannel) return "Select a channel for this post.";
    if (!videoUrl.trim()) return "Paste the YouTube or Instagram video link.";
    if (!embedReady) return parsed.error || "The video link is not a supported YouTube or Instagram URL.";
    if (platformMismatch && parsedPlatform) {
      return parsedPlatform === "youtube"
        ? "That is a YouTube link. Switch Platform to YouTube (or paste an Instagram link)."
        : "That is an Instagram link. Switch Platform to Instagram (or paste a YouTube link).";
    }
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) return "Add a post title (at least 2 characters).";
    if (cleanTitle.length > 100) return "Keep the title under 100 characters.";
    if (excerpt.trim().length > 300) return "Keep the SEO excerpt under 300 characters.";
    if (trimmedThumbnail && !thumbnailIsSafe) return "Thumbnail URL must be a valid https:// image link.";
    if (!content.trim()) return "Write the blog post content before publishing.";
    for (let i = 0; i < resources.length; i += 1) {
      const resource = resources[i];
      const n = i + 1;
      if (resource.uploading) return `Resource #${n}: wait for the upload to finish.`;
      if (!resource.label.trim()) return `Resource #${n}: add a button label.`;
      if (resource.type === "link" && !isSafeHttpUrl(resource.url.trim())) {
        return `Resource #${n} (${resource.label.trim()}): enter a valid http(s) URL.`;
      }
      if ((resource.type === "pdf" || resource.type === "image") && !resource.url) {
        return `Resource #${n} (${resource.label.trim()}): upload the ${resource.type === "pdf" ? "PDF" : "image"} file.`;
      }
      if (resource.type === "prompt" && !resource.content.trim()) {
        return `Resource #${n} (${resource.label.trim()}): paste the prompt text.`;
      }
      if (resource.type === "skill" && !resource.url && !resource.content.trim()) {
        return `Resource #${n} (${resource.label.trim()}): upload a skill file or paste the Markdown.`;
      }
    }
    return null;
  }

  async function handlePublish() {
    if (saving) return;
    const error = validate();
    if (error) {
      setFormError(error);
      toast(error, "error");
      return;
    }
    setFormError(null);
    setSaving(true);

    const drafts: ResourceDraft[] = resources.map((resource, index) => ({
      id: resource.id,
      type: resource.type,
      label: resource.label.trim(),
      url: ["link", "pdf", "image", "skill"].includes(resource.type) ? resource.url.trim() || null : null,
      content: (resource.type === "prompt" || resource.type === "skill") && resource.content.trim() ? resource.content : null,
      file_name: resource.fileName || null,
      display_order: index,
    }));

    try {
      const result = await savePost({
        id: initialVideo?.id,
        platform,
        channel_id: channelId,
        title: title.trim(),
        video_url: videoUrl.trim(),
        embed_type: parsed.embedType,
        thumbnail_url: trimmedThumbnail || null,
        excerpt: excerpt.trim(),
        blog_content: content,
        resources: drafts,
      });
      if (result.ok) {
        toast(isEdit ? "Post updated — changes are live!" : "Post published live!", "success");
        router.push(`${adminPath}/dashboard`);
        router.refresh();
        return;
      }
      setFormError(result.error || "Could not save the post.");
      toast(result.error || "Could not save the post.", "error");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save the post.";
      setFormError(message);
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  const labelClass = "brut-label";
  const selectWrap = "relative";

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href={`${adminPath}/dashboard`}
            className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-ink/65 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            Back to Dashboard
          </Link>
          <p className="mt-3 font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-ink/55">
            {isEdit ? "Edit existing blog guide" : "Create a new blog guide"}
          </p>
          <h1 className="mt-1.5 flex flex-wrap items-center gap-2.5 text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">
            {isEdit ? <Pencil className="h-7 w-7" strokeWidth={2.8} aria-hidden="true" /> : null}
            {isEdit ? "Edit Blog Post" : "New Blog Post"}
          </h1>
        </div>
        {isEdit ? (
          <span className="brut-pill self-start bg-sky shadow-brut-sm sm:self-auto">Editing live post</span>
        ) : (
          <span className="brut-pill self-start bg-lime shadow-brut-sm sm:self-auto">Draft → Publish</span>
        )}
      </div>

      <form
        className="mt-6 flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void handlePublish();
        }}
        noValidate
      >
        {/* 01 — Source */}
        <SectionCard number="01" title="Video Source" note="Platform filters the channel list">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-platform" className={labelClass}>
                Platform
              </label>
              <div className={selectWrap}>
                <select
                  id="post-platform"
                  value={platform}
                  onChange={(event) => setPlatform(event.target.value as Platform)}
                  className="brut-input appearance-none pr-9"
                >
                  <option value="insta">Instagram</option>
                  <option value="youtube">YouTube</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  strokeWidth={3}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label htmlFor="post-channel" className={labelClass}>
                Channel
              </label>
              <div className={selectWrap}>
                <select
                  id="post-channel"
                  value={channelId}
                  onChange={(event) => setChannelId(event.target.value)}
                  className="brut-input appearance-none pr-9"
                  disabled={filteredChannels.length === 0}
                >
                  {filteredChannels.length === 0 ? <option value="">No channels for this platform</option> : null}
                  {filteredChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      {channel.name} ({channel.handle})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  strokeWidth={3}
                  aria-hidden="true"
                />
              </div>
              {filteredChannels.length === 0 ? (
                <p className="mt-1.5 text-xs font-bold text-coral">
                  Add a channel for this platform in Manage Channels first.
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="post-video-url" className={cn(labelClass, "mb-0")}>
                Video URL
              </label>
              {embedReady ? (
                <span className="inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-lime px-2 py-1 text-[10px] font-black uppercase leading-none tracking-wide shadow-brut-sm">
                  <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
                  Auto-embed ready
                </span>
              ) : videoUrl.trim() && parsed.error ? (
                <span className="text-[11px] font-bold text-coral">{parsed.error}</span>
              ) : null}
            </div>
            <div className="relative mt-1.5">
              <Link2
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
                strokeWidth={2.8}
                aria-hidden="true"
              />
              <input
                id="post-video-url"
                type="url"
                inputMode="url"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=...  or  https://www.instagram.com/reel/..."
                className="brut-input pl-9 font-mono-code text-sm"
                aria-invalid={Boolean(videoUrl.trim() && parsed.error)}
              />
            </div>
            <p className="mt-1.5 text-xs font-medium text-ink/60">
              The embed type is detected automatically — YouTube uses youtube-nocookie, Instagram uses its /embed frame.
              {embedReady && parsed.providerId ? (
                <span className="ml-1 font-mono-code font-bold text-ink">
                  [{parsed.embedType} · {parsed.providerId}]
                </span>
              ) : null}
            </p>
            {platformMismatch && parsedPlatform ? (
              <p
                role="alert"
                className="mt-2 flex items-start gap-2 rounded-xl border-2 border-ink bg-coral px-3 py-2 text-xs font-bold leading-snug shadow-brut-sm"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
                {parsedPlatform === "youtube"
                  ? "This is a YouTube link, but the selected platform is Instagram. Switch Platform to YouTube or paste an Instagram reel link."
                  : "This is an Instagram link, but the selected platform is YouTube. Switch Platform to Instagram or paste a YouTube link."}
              </p>
            ) : null}
          </div>

          {/* Live mini preview */}
          <div className="mt-5">
            <p className="brut-label">Live mini preview</p>
            {previewParsed.embedType !== "none" && !previewParsed.error && previewParsed.embedUrl ? (
              <div className="mt-1 grid gap-4 rounded-2xl border-2 border-dashed border-ink/35 bg-white/60 p-3 sm:grid-cols-[minmax(0,320px)_minmax(0,1fr)] sm:items-start sm:p-4">
                <div className="w-full">
                  <VideoEmbed
                    key={previewParsed.canonicalUrl ?? previewUrl}
                    videoUrl={previewUrl.trim()}
                    embedType={previewParsed.embedType}
                    title="Live preview"
                    compact
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/50">
                    Detected embed
                  </p>
                  <p className="mt-1 text-sm font-black uppercase">
                    {previewParsed.embedType === "youtube" ? "YouTube (privacy-friendly)" : "Instagram embed"}
                  </p>
                  <p className="mt-2 break-all font-mono-code text-[11px] font-semibold leading-relaxed text-ink/65">
                    {previewParsed.embedUrl}
                  </p>
                  <a
                    href={previewParsed.canonicalUrl ?? "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brut-btn brut-btn-sm mt-3 bg-paper px-3 py-1.5 text-[10px]"
                  >
                    <ExternalLink className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    Open original
                  </a>
                  <p className="mt-3 text-[11px] font-semibold leading-snug text-ink/50">
                    Previews use the real platform embed. If a creator&apos;s video is private, the embed may show a
                    login/error frame — the post still links to the original.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-1 flex min-h-[120px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink/35 bg-white/50 px-4 py-6 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-sun shadow-brut-sm">
                  <Eye className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
                </span>
                <p className="mt-2.5 text-sm font-black uppercase">Preview appears here</p>
                <p className="mt-1 max-w-sm text-xs font-medium text-ink/55">
                  Paste a public YouTube video, Short, or Instagram reel/post link to see the live embed before publishing.
                </p>
              </div>
            )}
          </div>
        </SectionCard>

        {/* 02 — Details */}
        <SectionCard number="02" title="SEO & Post Details" note="Shown on cards, Google results & headings">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="post-title" className={labelClass}>
                Post title (H1)
              </label>
              <span className="font-mono-code text-[10px] font-bold text-ink/50">{title.length}/100</span>
            </div>
            <div className="relative">
              <Type
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
                strokeWidth={2.8}
                aria-hidden="true"
              />
              <input
                id="post-title"
                type="text"
                value={title}
                maxLength={100}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. How to Build an AI Coding Workflow in 2027"
                className="brut-input pl-9 text-base font-extrabold sm:text-lg"
              />
            </div>
            <p className="mt-1.5 text-xs font-medium text-ink/60">
              Aim for 45–65 characters and put the main keyword near the start. This is also the URL slug.
            </p>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label htmlFor="post-excerpt" className={labelClass}>
                SEO excerpt / summary
              </label>
              <span
                className={cn(
                  "font-mono-code text-[10px] font-bold",
                  excerpt.trim().length > 300 ? "text-coral" : excerpt.trim().length > 160 ? "text-ink/70" : "text-ink/50",
                )}
              >
                {excerpt.trim().length}/300 · ideal 140–160
              </span>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink/50"
                strokeWidth={2.8}
                aria-hidden="true"
              />
              <textarea
                id="post-excerpt"
                value={excerpt}
                onChange={(event) => setExcerpt(event.target.value)}
                rows={2}
                placeholder="One or two clear sentences that answer: what will the reader learn? Used on cards, Google results and the top of the post."
                className="brut-input resize-y pl-9 text-sm font-semibold leading-relaxed"
              />
            </div>
            <p className="mt-1.5 text-xs font-medium text-ink/60">
              Optional — leave it blank and the first paragraph of the post is used automatically.
            </p>
          </div>

          <div className="mt-4">
            <label htmlFor="post-thumbnail" className={labelClass}>
              Thumbnail image URL (optional)
            </label>
            <div className="relative">
              <ImageIcon
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
                strokeWidth={2.8}
                aria-hidden="true"
              />
              <input
                id="post-thumbnail"
                type="url"
                inputMode="url"
                value={thumbnailUrl}
                onChange={(event) => setThumbnailUrl(event.target.value)}
                placeholder={parsed.thumbnailUrl || "https://.../cover.jpg"}
                className="brut-input pl-9 font-mono-code text-sm"
                aria-invalid={Boolean(trimmedThumbnail && !thumbnailIsSafe)}
              />
            </div>
            <p className="mt-1.5 text-xs font-medium text-ink/60">
              Used for cards, social previews (Open Graph) and thumbnail structured data. Leave it blank to use the
              video&apos;s automatic thumbnail (YouTube) or the site cover image (Instagram).
            </p>
            {trimmedThumbnail && !thumbnailIsSafe ? (
              <p role="alert" className="mt-2 text-xs font-bold text-coral">
                Enter a valid https:// image URL or a /api/files/... path.
              </p>
            ) : null}
            {effectiveThumbnail ? (
              <div className="mt-3 flex items-center gap-3 rounded-xl border-2 border-dashed border-ink/30 bg-white/60 p-2.5">
                <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg border-2 border-ink bg-ink">
                  <img src={effectiveThumbnail} alt="Thumbnail preview" className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-wide">
                    {trimmedThumbnail ? "Custom thumbnail" : "Auto thumbnail"}
                  </p>
                  <p className="mt-0.5 break-all font-mono-code text-[10px] font-semibold text-ink/55">
                    {effectiveThumbnail}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </SectionCard>

        {/* 03 — Blog content */}
        <SectionCard number="03" title="Blog Post Content" note="Markdown supported · H2/H3 become sections & TOC">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 rounded-full border-brut border-ink bg-paper p-1 shadow-brut-sm">
              <button
                type="button"
                onClick={() => setContentTab("write")}
                className={cn(
                  "rounded-full border-2 px-3.5 py-1.5 text-xs font-black uppercase leading-none tracking-wide transition-colors",
                  contentTab === "write" ? "border-ink bg-lime" : "border-transparent hover:bg-white",
                )}
              >
                Write
              </button>
              <button
                type="button"
                onClick={() => setContentTab("preview")}
                className={cn(
                  "rounded-full border-2 px-3.5 py-1.5 text-xs font-black uppercase leading-none tracking-wide transition-colors",
                  contentTab === "preview" ? "border-ink bg-sun" : "border-transparent hover:bg-white",
                )}
              >
                Preview
              </button>
            </div>

            {contentTab === "write" ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => prefixLine("## ")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Section heading (H2)"
                >
                  <Heading2 className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  H2
                </button>
                <button
                  type="button"
                  onClick={() => prefixLine("### ")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Sub-heading (H3)"
                >
                  <Heading3 className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  H3
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap("**", "**", "bold text")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Bold"
                >
                  <Bold className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  Bold
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap("[", "](https://example.com)", "link text")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Link"
                >
                  <Link2 className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  Link
                </button>
                <button
                  type="button"
                  onClick={() => applyWrap("```\n", "\n```", "code here")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Code block"
                >
                  <Code className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  Code
                </button>
                <button
                  type="button"
                  onClick={() => prefixLine("- ")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Bullet list"
                >
                  <List className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  List
                </button>
                <button
                  type="button"
                  onClick={() => prefixLine("> ")}
                  className="brut-btn brut-btn-sm bg-paper px-2 py-1.5 text-[10px]"
                  title="Quote"
                >
                  <Quote className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  Quote
                </button>
              </div>
            ) : null}
          </div>

          {contentTab === "write" ? (
            <textarea
              ref={textareaRef}
              id="post-content"
              aria-label="Blog post content (Markdown)"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={20}
              placeholder={
                "Start with a short, direct answer to the question in the title.\n\n## Why this matters\nExplain the context in 2–3 short paragraphs.\n\n## Step-by-step guide\n1. First step\n2. Second step\n\n> Tip: pull out the most important insight as a quote.\n\n## FAQ\n### Question one?\nShort answer.\n\n## Final thoughts\nWrap up and tell the reader what to do next."
              }
              className="brut-input thin-scrollbar mt-3 min-h-[420px] resize-y font-mono-code text-[13px] font-medium leading-relaxed"
            />
          ) : (
            <div className="thin-scrollbar mt-3 max-h-[560px] min-h-[420px] overflow-y-auto rounded-xl border-brut border-ink bg-white p-4 shadow-brut-sm sm:p-6">
              {content.trim() ? (
                <MarkdownLite content={content} article />
              ) : (
                <p className="text-sm font-medium text-ink/50">Nothing to preview yet — write your blog post first.</p>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="brut-pill bg-paper">{stats.words} words</span>
            <span className="brut-pill bg-paper">~{stats.minutes} min read</span>
            <span className="brut-pill bg-paper">Markdown</span>
          </div>
          <p className="mt-2 text-xs font-medium leading-relaxed text-ink/55">
            SEO tips: use one <span className="font-mono-code font-bold">##</span> heading per main topic, include a{" "}
            <span className="font-mono-code font-bold">## FAQ</span> section (it becomes FAQ structured data for Google),
            and aim for 600+ helpful words with real examples, lists, tables or code.
          </p>
        </SectionCard>

        {/* 04 — Resources */}
        <ResourceUploader resources={resources} onChange={setResources} />

        {/* Publish bar */}
        <section className="brut-card overflow-hidden" aria-label="Publish">
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-base font-black uppercase tracking-tight">
                <Rocket className="h-5 w-5" strokeWidth={2.7} aria-hidden="true" />
                {isEdit ? "Ready to update?" : "Ready to go live?"}
              </p>
              <p className="mt-1 text-sm font-medium text-ink/65">
                {resources.length} resource{resources.length === 1 ? "" : "s"} attached · {stats.words} blog words
                {selectedChannel ? ` · ${selectedChannel.name}` : ""}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {resources.length === 0 ? (
                  <span className="brut-pill bg-paper text-ink/60">No resources</span>
                ) : (
                  resources.map((resource) => (
                    <span
                      key={resource.key}
                      className={cn(
                        "inline-flex max-w-[220px] items-center truncate rounded-md border-2 border-ink px-2 py-0.5 text-[10px] font-black uppercase leading-[1.3]",
                        RESOURCE_META[resource.type].bgClass,
                      )}
                    >
                      {resource.label.trim() || RESOURCE_META[resource.type].short}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              {formError ? (
                <p
                  role="alert"
                  className="flex max-w-xs items-start gap-1.5 rounded-xl border-2 border-ink bg-coral px-3 py-2 text-xs font-bold leading-snug"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
                  {formError}
                </p>
              ) : null}
              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
                <Link href={`${adminPath}/dashboard`} className="brut-btn bg-paper px-4 py-3 text-sm">
                  Cancel
                </Link>
                <button type="submit" disabled={saving} className="brut-btn bg-lime px-6 py-3 text-base">
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} aria-hidden="true" />
                      {isEdit ? "Saving…" : "Publishing…"}
                    </>
                  ) : (
                    <>
                      {isEdit ? "Save Changes" : "Publish Live"}
                      <Send className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}
