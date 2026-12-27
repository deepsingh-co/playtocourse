import type { MetadataRoute } from "next";
import { GUIDES } from "@/content/guides";
import { getPublicCourses } from "@/lib/queries/courses";
import { getSiteUrl } from "@/lib/seo";

// Built on request so newly published courses and APP_URL changes show up without a rebuild.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/courses`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const guidePages: MetadataRoute.Sitemap = GUIDES.map((guide) => ({
    url: `${base}/guides/${guide.slug}`,
    lastModified: new Date(`${guide.updatedAt}T00:00:00Z`),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  let coursePages: MetadataRoute.Sitemap = [];
  try {
    const { courses } = await getPublicCourses();
    coursePages = courses.map((course) => ({
      url: `${base}/courses/${course.slug}`,
      lastModified: course.createdAt ? new Date(course.createdAt) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));
  } catch (error) {
    console.error("Sitemap could not load courses", error);
  }

  return [...staticPages, ...guidePages, ...coursePages];
}
