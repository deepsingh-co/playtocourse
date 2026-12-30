import { notFound } from "next/navigation";
import {
  PostEditor,
  type EditorChannel,
  type EditorInitialVideo,
} from "@/components/admin/PostEditor";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminSecretPath } from "@/lib/config";
import { getAllChannelsWithVideos, getVideoByIdForAdmin } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "Edit Post" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [video, all] = await Promise.all([
    getVideoByIdForAdmin(id),
    getAllChannelsWithVideos({ includeUnpublished: true }),
  ]);
  if (!video) notFound();

  const channels: EditorChannel[] = all.map((channel) => ({
    id: channel.id,
    name: channel.name,
    handle: channel.handle,
    platform: channel.platform,
    accent_color: channel.accent_color,
  }));

  const initialVideo: EditorInitialVideo = {
    id: video.id,
    channel_id: video.channel_id,
    title: video.title,
    video_url: video.video_url,
    embed_type: video.embed_type,
    thumbnail_url: video.thumbnail_url,
    excerpt: video.excerpt ?? "",
    blog_content: video.blog_content,
    platform: video.channel.platform,
    resources: video.resources.map((resource) => ({
      id: resource.id,
      type: resource.type,
      label: resource.label,
      url: resource.url,
      content: resource.content,
      file_name: resource.file_name,
    })),
  };

  return <PostEditor adminPath={getAdminSecretPath()} channels={channels} initialVideo={initialVideo} />;
}
