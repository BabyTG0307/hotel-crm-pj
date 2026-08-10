/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Next's Node build traces pg-cloudflare's empty fallback. OpenNext later
  // bundles with the workerd condition, so include the actual socket adapter.
  outputFileTracingIncludes: {
    "/*": ["node_modules/pg-cloudflare/dist/**/*"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

import("@opennextjs/cloudflare").then((module) => module.initOpenNextCloudflareForDev());
