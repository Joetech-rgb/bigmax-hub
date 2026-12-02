import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  devIndicators: false,
  skipTrailingSlashRedirect: true,
  allowedDevOrigins: ["*.devtunnels.ms", "*.*.devtunnels.ms", "*.*.*.devtunnels.ms"],
  async rewrites() {
    return [
      { source: "/api/:path*", destination: "http://127.0.0.1:8000/api/:path*" },
      { source: "/media/:path*", destination: "http://127.0.0.1:8000/media/:path*" },
    ];
  },
};

export default nextConfig;