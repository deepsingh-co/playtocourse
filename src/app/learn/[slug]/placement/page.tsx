import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PlacementTest } from "@/components/learn/placement-test";
import { getAuthUser } from "@/lib/auth/session";
import { getLearnCourseData } from "@/lib/queries/courses";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Placement check · ${slug}`,
    description: "A few quick questions to skip the lessons you already know.",
    robots: { index: false, follow: false },
  };
}

export default async function PlacementPage({ params }: { params: Params }) {
  const { slug } = await params;
  const user = await getAuthUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/learn/${slug}/placement`)}`);

  const data = await getLearnCourseData(slug, user.id, { createEnrollment: true });
  if (!data) notFound();

  return (
    <PlacementTest
      course={{ slug: data.course.slug, title: data.course.title, channelTitle: data.course.channelTitle }}
      questions={data.placement}
      alreadySkippedIds={data.enrollment.skippedLessonIds}
      lessonTitles={Object.fromEntries(data.lessons.map((l) => [l.id, l.title]))}
      completedLessonIds={data.completedLessonIds}
    />
  );
}
