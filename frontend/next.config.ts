import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  // /api/* is handled by app/api/[...path]/route.ts proxy so that
  // Authorization and other headers are forwarded to the backend.
  // (next.config rewrites do not forward request headers.)
};

module.exports = nextConfig;