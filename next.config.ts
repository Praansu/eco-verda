import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server mode (auth + API routes + Prisma) — do not set output: "export".
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
    ],
    unoptimized: true,
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;