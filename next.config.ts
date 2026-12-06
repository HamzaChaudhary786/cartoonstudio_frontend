import type { NextConfig } from "next";

const rawBackendUrl = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (!process.env.VERCEL ? "http://127.0.0.1:8000" : "")
)
  .trim()
  .replace(/\/+$/, "");

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (!rawBackendUrl || !/^https?:\/\//i.test(rawBackendUrl)) {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${rawBackendUrl}/api/:path*`,
      },
      {
        source: "/storage/:path*",
        destination: `${rawBackendUrl}/storage/:path*`,
      },
    ];
  },
};

export default nextConfig;
