import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Small self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  images: { unoptimized: true },
  devIndicators: false,
  // GitHub Codespaces opens the app through a forwarded *.app.github.dev URL.
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:3000", "*.app.github.dev"],
    },
  },
};

export default nextConfig;
