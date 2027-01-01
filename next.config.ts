import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stops Next.js from adding its own AGENTS.md file to the project.
  agentRules: false,
  experimental: {
    // A CV file can have up to 5 MB. Without this line the limit is 1 MB.
    serverActions: { bodySizeLimit: "6mb" },
    agentUpgrade: false,
    // An old cache on disk can crash the dev server after files change
    // (vercel/next.js issue 103265). Without it, the first start is a bit slower.
    turbopackFileSystemCacheForDev: false,
  },
  // Keeps the text of your CV out of the terminal.
  logging: { serverFunctions: false },
  // PGlite loads its own files, so Next.js should not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      // Lets Next.js understand Tailwind CSS.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
