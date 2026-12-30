import { SITE_BRAND_LINE, SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/config";
import { metaDescription } from "@/lib/blog";
import type { Channel, VideoDetail, VideoWithResources } from "@/lib/types";

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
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

export function websiteJsonLd(): Record<string, unknown> {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: `${base}/`,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        publisher: { "@id": `${base}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${base}/?tab=youtube&q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: SITE_NAME,
        url: `${base}/`,
        logo: {
          "@type": "ImageObject",
          url: `${base}/og.png`,
          width: 1200,
          height: 630,
        },
        description: SITE_BRAND_LINE,
      },
    ],
  };
}

export function channelJsonLd(channel: Channel, posts: VideoWithResources[]): Record<string, unknown>[] {
  const base = getSiteUrl();
  const channelUrl = absoluteUrl(`/channel/${channel.slug}`);
  const graph: Record<string, unknown>[] = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: channel.name, path: `/channel/${channel.slug}` },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url: channelUrl,
      name: `${channel.name} (${channel.handle})`,
      description: channel.bio,
      inLanguage: "en",
      isPartOf: { "@id": `${base}/#website` },
      mainEntity: {
        "@type": "Person",
        name: channel.name,
        alternateName: channel.handle,
        description: channel.bio,
        url: channelUrl,
        image: channel.avatar_url ? absoluteUrl(channel.avatar_url) : `${base}/og.png`,
        sameAs: [channel.profile_url],
      },
    },
  ];
  if (posts.length > 0) {
    graph.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${channel.name} guides & resources`,
      numberOfItems: posts.length,
      itemListElement: posts.slice(0, 50).map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: post.title,
        url: absoluteUrl(`/blog/${post.slug}`),
      })),
    });
  }
  return graph;
}

export function postJsonLd(post: VideoDetail): Record<string, unknown>[] {
  const base = getSiteUrl();
  const url = absoluteUrl(`/blog/${post.slug}`);
  const description = metaDescription(post.excerpt, post.blog_content, 300);
  const image = post.thumbnail_url || post.channel.avatar_url || "/og.png";
  const out: Record<string, unknown>[] = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: post.title, path: `/blog/${post.slug}` },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description,
      image: [absoluteUrl(image)],
      datePublished: post.created_at,
      dateModified: post.created_at,
      inLanguage: "en",
      articleSection: "Creator Guides",
      url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      author: {
        "@type": "Person",
        name: post.channel.name,
        alternateName: post.channel.handle,
        url: absoluteUrl(`/channel/${post.channel.slug}`),
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: `${base}/`,
        logo: { "@type": "ImageObject", url: `${base}/og.png`, width: 1200, height: 630 },
      },
      isPartOf: { "@id": `${base}/#website` },
    },
  ];

  if (post.embed_type === "youtube" || post.embed_type === "instagram") {
    const thumbnail = post.thumbnail_url
      ? absoluteUrl(post.thumbnail_url)
      : post.embed_type === "youtube"
        ? `https://i.ytimg.com/vi/${post.video_url.match(/[?&]v=([A-Za-z0-9_-]+)/)?.[1] ?? ""}/hqdefault.jpg`
        : absoluteUrl("/og.png");
    const videoNode: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: post.title,
      description,
      thumbnailUrl: [thumbnail],
      uploadDate: post.created_at,
      url,
      isFamilyFriendly: true,
      publisher: { "@type": "Organization", name: SITE_NAME, url: `${base}/` },
    };
    if (post.embed_type === "youtube") {
      const id = post.video_url.match(/[?&]v=([A-Za-z0-9_-]+)/)?.[1];
      if (id) {
        videoNode.embedUrl = `https://www.youtube-nocookie.com/embed/${id}`;
        videoNode.contentUrl = `https://www.youtube.com/watch?v=${id}`;
      }
    } else {
      videoNode.contentUrl = post.video_url;
    }
    out.push(videoNode);
  }

  return out;
}

export function faqJsonLd(faq: { question: string; answer: string }[]): Record<string, unknown> | null {
  if (faq.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
