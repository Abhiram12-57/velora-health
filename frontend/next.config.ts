import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the isolated Playwright app to run beside a developer's existing server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
