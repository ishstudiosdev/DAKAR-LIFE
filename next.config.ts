import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  async redirects() {
    return [{ source: "/map", destination: "/game", permanent: true }];
  },
};
export default nextConfig;
