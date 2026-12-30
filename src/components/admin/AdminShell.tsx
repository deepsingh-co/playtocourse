"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Inbox, LayoutDashboard, LogOut, PanelsTopLeft, PlusCircle } from "lucide-react";
import { logoutAdmin } from "@/app/studio-admin/actions";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/format";

interface NavItem {
  key: "dashboard" | "new" | "channels" | "messages";
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AdminShell({
  adminPath,
  email,
  mode,
  unreadMessages = 0,
  children,
}: {
  adminPath: string;
  email: string;
  mode: "supabase" | "mock";
  unreadMessages?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "";
  const isNew = pathname.includes("/new-post") || pathname.includes("/edit/");
  const isChannels = pathname.endsWith("/channels");
  const isMessages = pathname.endsWith("/messages");
  const activeKey: NavItem["key"] = isMessages ? "messages" : isChannels ? "channels" : isNew ? "new" : "dashboard";

  const items: NavItem[] = [
    { key: "dashboard", href: `${adminPath}/dashboard`, label: "Dashboard", icon: LayoutDashboard },
    { key: "new", href: `${adminPath}/new-post`, label: "+ New Post", icon: PlusCircle },
    { key: "channels", href: `${adminPath}/channels`, label: "Manage Channels", icon: PanelsTopLeft },
    {
      key: "messages",
      href: `${adminPath}/messages`,
      label: "Messages",
      icon: Inbox,
      badge: unreadMessages > 0 ? unreadMessages : undefined,
    },
  ];

  return (
    <div className="min-h-screen lg:pl-[264px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r-brut border-ink bg-paper lg:flex">
        <div className="border-b-brut border-ink px-5 py-5">
          <Logo href={`${adminPath}/dashboard`} admin compact />
          <p className="mt-2.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/55">
            Admin Console · {mode === "supabase" ? "Live" : "Preview"}
          </p>
        </div>

        <nav className="flex flex-1 flex-col gap-2 px-4 py-5" aria-label="Admin navigation">
          <p className="px-1 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">Workspace</p>
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeKey === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-sm font-black uppercase tracking-tight transition-all duration-100",
                  active
                    ? "border-ink bg-lime shadow-brut-sm"
                    : "border-transparent text-ink/75 hover:border-ink hover:bg-white",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2.7} aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-ink bg-coral px-1 font-mono-code text-[10px] font-black leading-none">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}

          <div className="my-3 border-t-2 border-dashed border-ink/25" />

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-xl border-2 border-transparent px-3.5 py-2.5 text-sm font-black uppercase tracking-tight text-ink/75 transition-all duration-100 hover:border-ink hover:bg-white"
          >
            <ExternalLink className="h-[18px] w-[18px] shrink-0" strokeWidth={2.7} aria-hidden="true" />
            Live Site
          </Link>

          <div className="flex-1" />

          <div className="rounded-2xl border-brut border-ink bg-white p-3.5 shadow-brut-sm">
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-ink/55">Signed in as</p>
            <p className="mt-1 break-all text-[13px] font-extrabold leading-tight">{email}</p>
            <form action={logoutAdmin} className="mt-3">
              <button type="submit" className="brut-btn brut-btn-sm w-full bg-coral px-3 py-2 text-[11px]">
                <LogOut className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                Logout
              </button>
            </form>
          </div>
        </nav>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b-brut border-ink bg-paper/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Logo href={`${adminPath}/dashboard`} admin compact />
          <form action={logoutAdmin}>
            <button type="submit" className="brut-btn brut-btn-sm bg-coral px-3 py-2 text-[11px]">
              <LogOut className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              Logout
            </button>
          </form>
        </div>
        <nav className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-3" aria-label="Admin navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeKey === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full border-2 border-ink px-3.5 py-1.5 text-xs font-black uppercase leading-none tracking-tight transition-colors",
                  active ? "bg-lime shadow-brut-sm" : "bg-paper",
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                {item.label}
                {item.badge ? (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border border-ink bg-coral px-1 font-mono-code text-[9px] font-black leading-none">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-14 pt-6 sm:px-6 lg:pt-9">{children}</main>
    </div>
  );
}
