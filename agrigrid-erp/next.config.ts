import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Monorepo has a parent `package-lock.json`; pin Turbopack to this app. */
const turbopackRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      /** Registration photos are sent as data URLs via workspace server actions. */
      bodySizeLimit: "4mb",
    },
  },
  turbopack: {
    root: turbopackRoot,
  },
  async redirects() {
    return [
      { source: "/control-tower", destination: "/overview", permanent: false },
      { source: "/enquiries", destination: "/bookings", permanent: false },
      { source: "/active-jobs", destination: "/work-orders", permanent: false },
      { source: "/intelligence", destination: "/overview", permanent: false },
      { source: "/digital-twin", destination: "/overview", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;