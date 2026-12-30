import Link from "next/link";
import { BookOpenText, Code2, Inbox, MousePointerClick, PanelsTopLeft, Plus } from "lucide-react";
import { PostsTable, type PostRow } from "@/components/admin/PostsTable";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminSecretPath } from "@/lib/config";
import { getDashboardData } from "@/lib/data";
import { formatCompact, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  await requireAdmin();
  const data = await getDashboardData();
  const adminPath = getAdminSecretPath();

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
      label: "Channels",
      value: data.channels,
      display: String(data.channels),
      note: "Connected creators",
      color: "#4BE3FF",
      icon: PanelsTopLeft,
    },
    {
      label: "Published Posts",
      value: data.posts,
      display: String(data.posts),
      note: "Live blog guides",
      color: "#FFE14D",
      icon: BookOpenText,
    },
    {
      label: "Resource Clicks",
      value: data.clicks,
      display: data.clicks > 9999 ? formatCompact(data.clicks) : data.clicks.toLocaleString("en-US"),
      note: "Across every resource",
      color: "#FF5C77",
      icon: MousePointerClick,
    },
    {
      label: "Active Skills",
      value: data.activeSkills,
      display: String(data.activeSkills),
      note: "Downloadable .md skills",
      color: "#B8F836",
      icon: Code2,
    },
    {
      label: "Unread Messages",
      value: data.unreadMessages,
      display: String(data.unreadMessages),
      note: "From the contact form",
      color: "#C8A8FF",
      icon: Inbox,
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-ink/55">
            Overview · {formatDate(new Date().toISOString())}
          </p>
          <h1 className="mt-1.5 text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-ink/70">
            Publish SEO-friendly blog guides, attach dynamic resources, read contact messages and watch every click roll
            in.
          </p>
        </div>
        <Link href={`${adminPath}/new-post`} className="brut-btn w-full bg-lime px-5 py-3 text-sm sm:w-auto">
          <Plus className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
          New Blog Post
        </Link>
      </div>

      {/* KPI cards */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" aria-label="Key metrics">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const card = (
            <div className="brut-card relative h-full overflow-hidden">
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
                <p className="mt-3 text-4xl font-black leading-none tracking-[-0.05em] sm:text-[40px]">{kpi.display}</p>
                <p className="mt-2 text-xs font-bold text-ink/55">{kpi.note}</p>
              </div>
            </div>
          );
          return kpi.label === "Unread Messages" ? (
            <Link key={kpi.label} href={`${adminPath}/messages`} className="block rounded-2xl">
              {card}
            </Link>
          ) : (
            <div key={kpi.label}>{card}</div>
          );
        })}
      </section>

      {/* Posts table */}
      <section className="mt-9" aria-labelledby="posts-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 id="posts-heading" className="text-xl font-black uppercase tracking-tight sm:text-2xl">
              Blog Posts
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
