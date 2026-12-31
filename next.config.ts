import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Embedded Postgres fallback (src/db/index.ts) loads its Wasm from node_modules at runtime.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Allow the Arena live-preview origin to load dev assets.
  allowedDevOrigins: ["*.e2b.app"],
  // WebP only: AVIF saves a little more but takes seconds to encode the first time a photo is asked for.
  images: { formats: ["image/webp"], qualities: [75], minimumCacheTTL: 31_536_000 },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
