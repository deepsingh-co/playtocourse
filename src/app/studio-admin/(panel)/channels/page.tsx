import { ChannelsManager } from "@/components/admin/ChannelsManager";
import { requireAdmin } from "@/lib/admin-auth";
import { getAllChannelsWithVideos } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "Manage Channels" };

export default async function AdminChannelsPage() {
  await requireAdmin();
  const channels = await getAllChannelsWithVideos({ includeUnpublished: true });
  const plain = channels.map((channel) => ({
    id: channel.id,
    slug: channel.slug,
    platform: channel.platform,
    name: channel.name,
    handle: channel.handle,
    profile_url: channel.profile_url,
    avatar_url: channel.avatar_url,
    bio: channel.bio,
    badge: channel.badge,
    accent_color: channel.accent_color,
    step1_label: channel.step1_label,
    step2_label: channel.step2_label,
    display_order: channel.display_order,
    created_at: channel.created_at,
  }));
  return <ChannelsManager channels={plain} />;
}
