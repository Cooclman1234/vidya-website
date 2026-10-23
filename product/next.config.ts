import path from "node:path";
import type { NextConfig } from "next";

/* This app lives inside the landing site's repository (../ is the marketing
   site, a separate Next app), next to ../auth, the sign-in package it shares.
   The root is the repository, so the build can reach ../auth; this app's own
   lockfile and node_modules still decide every other import. */
const repository = path.resolve(__dirname, "..");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: repository },
  outputFileTracingRoot: repository,
  // @vidya/auth is TypeScript source, compiled as part of this app.
  transpilePackages: ["@vidya/auth"],
  // The tutor reads its system prompts from /prompts at runtime.
  outputFileTracingIncludes: {
    "/api/tutor": ["./prompts/**/*"],
  },
};

export default nextConfig;
