"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  Compass,
  LogOut,
  Menu,
  NotebookPen,
  Plus,
  Settings,
  Trophy,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { apiRequest } from "@/lib/client-api";
import { cn, initials } from "@/lib/utils";

export type SidebarCourse = {
  slug: string;
  title: string;
  percent: number;
  href: string;
  nextLessonTitle: string | null;
};

export type ShellUser = { name: string; email: string };

const NAV = [
  { href: "/dashboard", label: "Today", icon: CalendarDays },
  { href: "/courses", label: "Library", icon: Compass },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/notes", label: "My notes", icon: NotebookPen },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  user,
  courses,
  children,
}: {
  user: ShellUser;
  courses: SidebarCourse[];
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close the mobile drawer whenever navigation lands on a new route.
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-dvh bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] border-r border-line bg-card lg:block">
        <SidebarContent user={user} courses={courses} />
      </aside>

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-ink"
          >
            <Menu className="h-[18px] w-[18px]" aria-hidden />
          </button>
          <Logo />
          <ThemeToggle />
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 h-full w-full cursor-default bg-[var(--scrim)] backdrop-blur-sm"
            />
            <div className="absolute inset-y-0 left-0 w-[304px] max-w-[86vw] animate-fade-in border-r border-line bg-card shadow-lift">
              <SidebarContent user={user} courses={courses} onNavigate={() => setMobileOpen(false)} showClose />
            </div>
          </div>
        )}

        <main id="main" className="min-h-[calc(100dvh-4rem)] lg:min-h-dvh">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  user,
  courses,
  onNavigate,
  showClose = false,
}: {
  user: ShellUser;
  courses: SidebarCourse[];
  onNavigate?: () => void;
  showClose?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(null);
    const result = await apiRequest("/api/auth/logout", { method: "POST" });
    if (!result.ok && result.status !== 401) {
      setLoggingOut(false);
      setLogoutError(result.error);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <Logo href="/dashboard" />
        {showClose && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-soft hover:bg-paper-2 hover:text-ink"
          >
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        )}
      </div>

      <div className="px-4 pb-4">
        <Link
          href="/new"
          onClick={onNavigate}
          className={cn("btn btn-primary btn-block", isActive(pathname, "/new") && "ring-2 ring-brand/40 ring-offset-2 ring-offset-card")}
        >
          <Plus className="h-4 w-4" aria-hidden />
          New course
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto scroll-slim px-4 pb-4">
        <nav aria-label="Workspace" className="space-y-1">
          <p className="px-2 pb-2 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-mute">Workspace</p>
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.92rem] font-medium transition-colors",
                  active ? "bg-lime text-on-lime" : "text-ink-soft hover:bg-paper-2 hover:text-ink",
                )}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-7">
          <div className="flex items-center justify-between px-2 pb-2">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-mute">My courses</p>
            {courses.length > 0 && (
              <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[0.68rem] font-semibold text-ink-mute">
                {courses.length}
              </span>
            )}
          </div>

          {courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-paper px-3.5 py-4 text-[0.82rem] leading-relaxed text-ink-mute">
              Courses you start or build will show up here, with your next lesson one click away.
            </div>
          ) : (
            <ul className="space-y-1.5">
              {courses.map((course) => (
                <li key={course.slug}>
                  <Link
                    href={course.href}
                    onClick={onNavigate}
                    className="group block rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-line hover:bg-paper-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-2 text-[0.84rem] font-semibold leading-snug text-ink">
                        {course.title}
                      </span>
                      <span className="mt-0.5 shrink-0 text-[0.7rem] font-semibold text-ink-mute">{course.percent}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-2">
                      <div
                        className="h-full rounded-full bg-brand transition-[width] duration-500"
                        style={{ width: `${Math.max(course.percent, 3)}%` }}
                      />
                    </div>
                    {course.nextLessonTitle && (
                      <p className="mt-1.5 truncate text-[0.74rem] text-ink-mute">
                        Next: <span className="text-ink-soft">{course.nextLessonTitle}</span>
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="border-t border-line p-4">
        {logoutError && (
          <p role="alert" className="mb-2 rounded-lg bg-danger-bg px-2.5 py-1.5 text-[0.78rem] text-danger">
            {logoutError}
          </p>
        )}
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-paper p-2.5">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[0.8rem] font-bold text-on-brand"
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.86rem] font-semibold text-ink">{user.name}</p>
            <p className="truncate text-[0.74rem] text-ink-mute">{user.email}</p>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <ThemeToggle />
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="btn btn-ghost btn-sm flex-1 justify-start"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {loggingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}
