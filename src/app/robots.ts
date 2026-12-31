import type { MetadataRoute } from "next";
import { getAdminSecretPath, getSiteUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  const secretPath = getAdminSecretPath();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/insta-downloader", "/youtube-downloader", "/channel/", "/video/"],
      disallow: ["/admin", "/admin/", "/studio-admin", "/studio-admin/", secretPath, `${secretPath}/`, "/api/admin/"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
