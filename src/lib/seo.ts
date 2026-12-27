/**
 * Central SEO configuration + schema.org builders.
 * Every builder returns plain JSON so it can be serialized into a
 * <script type="application/ld+json"> tag (nonce-protected by <JsonLd />).
 */

export const SITE_NAME = "PlayToCourse";
export const SITE_TAGLINE = "Turn any YouTube video into a course you finish";
export const SITE_DESCRIPTION =
  "PlayToCourse turns long YouTube videos into structured, finishable courses with lessons, study notes, quizzes, placement checks, a daily plan and trophies for finishing.";
export const DEFAULT_OG_ALT = "PlayToCourse — turn any YouTube video into a course you finish";
export const DEFAULT_SOCIAL_DESCRIPTION =
  "Lessons, notes, quizzes and a daily plan built from the YouTube videos you already meant to watch.";

export function getSiteUrl(): string {
  const raw = process.env.APP_URL?.trim() || "http://localhost:3000";
  try {
    const url = new URL(raw);
    return raw.replace(/\/+$/, "") || url.origin;
  } catch {
    return "http://localhost:3000";
  }
}

export function absoluteUrl(pathname = "/"): string {
  const base = getSiteUrl();
  if (!pathname || pathname === "/") return `${base}/`;
  return `${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function organizationJsonLd() {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: SITE_NAME,
    url: `${base}/`,
    logo: {
      "@type": "ImageObject",
      url: `${base}/icon.svg`,
      width: 64,
      height: 64,
    },
    email: "hello@playtocourse.com",
    description: SITE_DESCRIPTION,
    sameAs: [] as string[],
  };
}

export function websiteJsonLd() {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: SITE_NAME,
    alternateName: "PlayToCourse — YouTube to course",
    url: `${base}/`,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: { "@id": `${base}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}/courses?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function softwareApplicationJsonLd() {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${base}/#app`,
    name: SITE_NAME,
    url: `${base}/`,
    description: SITE_DESCRIPTION,
    applicationCategory: "EducationalApplication",
    applicationSubCategory: "Online learning",
    operatingSystem: "Any modern web browser",
    browserRequirements: "Requires JavaScript. Works in Chrome, Firefox, Safari and Edge.",
    isAccessibleForFree: true,
    inLanguage: "en",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${base}/pricing`,
    },
    featureList: [
      "Turn a public YouTube video into a structured course",
      "Curated course library with lessons, study notes and quizzes",
      "Placement checks that skip lessons you already know",
      "Timestamped personal notes",
      "Daily study plan that adapts to your pace",
      "Trophies, stars and completion notes for finished courses",
    ],
    publisher: { "@id": `${base}/#organization` },
  };
}

export function collectionPageJsonLd(options: {
  name: string;
  description: string;
  path: string;
  items: { name: string; path: string }[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name,
    description: options.description,
    url: absoluteUrl(options.path),
    isPartOf: { "@id": `${getSiteUrl()}/#website` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: options.items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

export function isoDuration(totalSeconds: number): string {
  const minutes = Math.max(1, Math.round(totalSeconds / 60));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `PT${hours > 0 ? `${hours}H` : ""}${mins > 0 || hours === 0 ? `${mins}M` : ""}`;
}

export function courseJsonLd(course: {
  slug: string;
  title: string;
  description: string;
  level: string;
  category: string;
  thumbnailUrl: string;
  channelTitle: string;
  youtubeId: string;
  createdAt: string;
  updatedAt: string;
  totalLessonSeconds: number;
  lessonCount: number;
  quizCount: number;
  teaches?: string[];
}) {
  const url = absoluteUrl(`/courses/${course.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    "@id": `${url}#course`,
    name: course.title,
    description: course.description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: `${getSiteUrl()}/`,
    },
    isAccessibleForFree: true,
    inLanguage: "en",
    educationalLevel: course.level,
    about: { "@type": "Thing", name: course.category },
    image: course.thumbnailUrl,
    datePublished: course.createdAt,
    dateModified: course.updatedAt,
    teaches: course.teaches && course.teaches.length > 0 ? course.teaches : undefined,
    numberOfCredits: undefined,
    offers: {
      "@type": "Offer",
      category: "Free",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
    },
    hasCourseInstance: [
      {
        "@type": "CourseInstance",
        courseMode: "online",
        courseWorkload: isoDuration(course.totalLessonSeconds),
        instructor: {
          "@type": "Person",
          name: course.channelTitle,
          description: `Original video creator on YouTube (video ${course.youtubeId})`,
        },
      },
    ],
  };
}

export function articleJsonLd(article: {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  updatedAt: string;
  keywords: string[];
}) {
  const base = getSiteUrl();
  const url = absoluteUrl(`/guides/${article.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    articleSection: article.category,
    keywords: article.keywords.join(", "),
    inLanguage: "en",
    image: [`${base}/og.png`],
    author: { "@type": "Organization", name: SITE_NAME, url: `${base}/about` },
    publisher: {
      "@type": "Organization",
      "@id": `${base}/#organization`,
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: `${base}/icon.svg` },
    },
  };
}
