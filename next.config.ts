import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    distDir: isDev ? ".next-dev" : ".next",
    output: "standalone",
    reactStrictMode: false, // For game canvas rendering loop
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: true,
    },
    webpack: (config, { dev }) => {
      if (dev) {
        const prev = config.watchOptions?.ignored;
        const extra = ['**/.playwright-cli/**'];
        config.watchOptions = {
          ...config.watchOptions,
          ignored: Array.isArray(prev) ? [...prev, ...extra] : extra,
        };
      }
      return config;
    },
  };
}




