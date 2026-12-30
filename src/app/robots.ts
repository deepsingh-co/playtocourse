import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The admin console lives on an unlinked secret path and is always
      // noindex (metadata + X-Robots-Tag header). These disallow rules are a
      // second layer that also covers the blocked /admin and legacy mounts.
      disallow: ["/admin", "/studio-admin", "/api/"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
