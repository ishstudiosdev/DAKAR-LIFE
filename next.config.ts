import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
const nextConfig = (phase: string): NextConfig => ({
  // Production builds must not overwrite the running development server's chunks.
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  async redirects() {
    return [{ source: "/map", destination: "/game", permanent: true }];
  },
});
export default nextConfig;
