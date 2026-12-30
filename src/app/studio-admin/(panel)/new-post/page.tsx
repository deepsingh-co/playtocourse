import { PostEditor, type EditorChannel } from "@/components/admin/PostEditor";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminSecretPath } from "@/lib/config";
import { getAllChannelsWithVideos } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "New Post" };

export default async function NewPostPage() {
  await requireAdmin();
  const all = await getAllChannelsWithVideos({ includeUnpublished: true });
  const channels: EditorChannel[] = all.map((channel) => ({
    id: channel.id,
    name: channel.name,
    handle: channel.handle,
    platform: channel.platform,
    accent_color: channel.accent_color,
  }));

  return <PostEditor adminPath={getAdminSecretPath()} channels={channels} />;
}
