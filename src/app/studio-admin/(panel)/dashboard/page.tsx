import Link from "next/link";
import { Layers, MousePointerClick, PanelsTopLeft, Plus, Video } from "lucide-react";
import { PostsTable, type PostRow } from "@/components/admin/PostsTable";
import { QuickBulkAddReels } from "@/components/admin/QuickBulkAddReels";
import { SyncYouTubeButton } from "@/components/admin/SyncYouTubeButton";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminSecretPath } from "@/lib/config";
import { getAllChannelsWithVideos, getDashboardData } from "@/lib/data";
import { formatCompact, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  await requireAdmin();
  const [data, allChannels] = await Promise.all([
    getDashboardData(),
    getAllChannelsWithVideos({ includeUnpublished: true }),
  ]);
  const adminPath = getAdminSecretPath();
  const instaChannels = allChannels
    .filter((c) => c.platform === "insta")
    .map((c) => ({ id: c.id, name: c.name, handle: c.handle }));

  const rows: PostRow[] = data.videos.map((video) => ({
    id: video.id,
    title: video.title,
    slug: video.slug,
    created_at: video.created_at,
    is_published: video.is_published,
    channelName: video.channel.name,
    channelHandle: video.channel.handle,
    channelPlatform: video.channel.platform,
    accent: video.channel.accent_color,
    resources: video.resources.map((resource) => ({ type: resource.type })),
    clicks: video.resources.reduce((sum, resource) => sum + (resource.click_count || 0), 0),
  }));

  const kpis = [
    {
      label: "Real Channels",
      value: data.channels,
      display: String(data.channels),
      note: "Connected Insta & YouTube",
      color: "#4BE3FF",
      icon: PanelsTopLeft,
    },
    {
      label: "Published Videos",
      value: data.posts,
      display: String(data.posts),
      note: "Live synced & uploaded",
      color: "#FFE14D",
      icon: Video,
    },
    {
      label: "Total Resources",
      value: data.totalResources,
      display: String(data.totalResources),
      note: `${data.activeSkills} downloadable skills`,
      color: "#B8F836",
      icon: Layers,
    },
    {
      label: "Resource Clicks",
      value: data.clicks,
      display: data.clicks > 9999 ? formatCompact(data.clicks) : data.clicks.toLocaleString("en-US"),
      note: "Across every attachment",
      color: "#FF5C77",
      icon: MousePointerClick,
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-ink/55">
            Overview · {formatDate(new Date().toISOString())}
          </p>
          <h1 className="mt-1.5 text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-ink/70">
            Sync real YouTube uploads, attach PDFs/prompts/skills/links/images, and publish live to user pages.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
          <SyncYouTubeButton label="Sync All YouTube Videos" />
          <Link href={`${adminPath}/new-post`} className="brut-btn shrink-0 bg-lime px-5 py-3 text-sm">
            <Plus className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
            Add Video / Resource
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key metrics">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="brut-card relative overflow-hidden">
              <div className="h-2.5 border-b-2 border-ink" style={{ backgroundColor: kpi.color }} />
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[11px] font-black uppercase tracking-[0.1em] text-ink/65">{kpi.label}</p>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-ink shadow-brut-sm"
                    style={{ backgroundColor: kpi.color }}
                    aria-hidden="true"
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2.8} />
                  </span>
                </div>
                <p className="mt-3 text-4xl font-black leading-none tracking-[-0.05em] sm:text-[42px]">{kpi.display}</p>
                <p className="mt-2 text-xs font-bold text-ink/55">{kpi.note}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Quick Bulk-Add Instagram Reels */}
      <div className="mt-8">
        <QuickBulkAddReels adminPath={adminPath} instaChannels={instaChannels} />
      </div>

      {/* Searchable posts table */}
      <section className="mt-9" aria-labelledby="posts-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 id="posts-heading" className="text-xl font-black uppercase tracking-tight sm:text-2xl">
              Videos &amp; Resources
            </h2>
            <span className="brut-pill bg-sun">{rows.length} total</span>
          </div>
          <p className="hidden text-xs font-bold uppercase tracking-wide text-ink/50 sm:block">
            Delete removes the post and all attached resources
          </p>
        </div>
        <PostsTable rows={rows} adminPath={adminPath} />
      </section>
    </div>
  );
}
