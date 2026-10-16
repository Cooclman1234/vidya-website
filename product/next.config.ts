import path from "node:path";
import type { NextConfig } from "next";

/* This app lives inside the landing site's repository (../ is the marketing
   site, a separate Next app). Pin the root to this folder, so neither build
   reaches into the other one's files or lockfile. */
const here = path.resolve(__dirname);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: here },
  outputFileTracingRoot: here,
  // The tutor reads its system prompts from /prompts at runtime.
  outputFileTracingIncludes: {
    "/api/tutor": ["./prompts/**/*"],
  },
};

export default nextConfig;
