import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Trailing slashes are normalised in middleware so that blocked paths like
  // /admin/ return a direct 404 (instead of a 308 to /admin).
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      // Posts moved from /video/[slug] to the SEO-friendly /blog/[slug] route.
      // 308 permanent so Google transfers any existing ranking signals.
      {
        source: "/video/:slug",
        destination: "/blog/:slug",
        permanent: true,
      },
      {
        source: "/video/:slug/",
        destination: "/blog/:slug",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
