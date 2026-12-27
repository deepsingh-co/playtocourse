import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell, type SidebarCourse } from "@/components/app-shell";
import { getAuthUser } from "@/lib/auth/session";
import { getUserCoursesOverview } from "@/lib/queries/courses";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();
  if (!user) {
    const headerList = await headers();
    const pathname = headerList.get("x-pathname");
    const next = pathname && pathname.startsWith("/") && !pathname.startsWith("//") ? pathname : "/dashboard";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const overviews = await getUserCoursesOverview(user.id);
  const sidebarCourses: SidebarCourse[] = overviews.slice(0, 6).map((overview) => ({
    slug: overview.course.slug,
    title: overview.course.title,
    percent: overview.percent,
    href: overview.nextLesson
      ? `/learn/${overview.course.slug}?lesson=${overview.nextLesson.id}`
      : `/courses/${overview.course.slug}`,
    nextLessonTitle: overview.remainingCount > 0 ? (overview.nextLesson?.title ?? null) : null,
  }));

  return (
    <AppShell user={{ name: user.name, email: user.email }} courses={sidebarCourses}>
      {children}
    </AppShell>
  );
}
